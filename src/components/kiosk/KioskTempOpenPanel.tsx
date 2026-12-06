import { useEffect, useRef, useState } from 'react';
import { kioskApi } from '../../api/kioskService';
import type { KioskLanguage } from '../../utils/kioskI18n';
import { kioskLocales } from '../../utils/kioskMessages';
import { formatKioskTime, tempOpenText } from '../../utils/kioskTempOpenMessages';

/**
 * Màn hình kiosk sau khi mở tạm: theo dõi cửa mở → đóng lại, báo đơn vẫn tiếp tục,
 * rồi tự quay về màn hình chính.
 */
export default function KioskTempOpenPanel({
  lang,
  outdoorMode,
  stationId,
  bookingId,
  bookingCode,
  sessionToken,
  lockerCode,
  usedCount,
  maxCount,
  endAt,
  initialDoorState,
  onDone,
  onHelp,
}: {
  lang: KioskLanguage;
  outdoorMode: boolean;
  stationId: string;
  bookingId: string;
  bookingCode: string;
  sessionToken: string;
  lockerCode: string;
  usedCount: number;
  maxCount: number;
  endAt: string;
  initialDoorState: string;
  onDone: () => void;
  onHelp: () => void;
}) {
  const tx = tempOpenText(lang);
  const [doorState, setDoorState] = useState(initialDoorState);
  const [closed, setClosed] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  // Theo dõi trạng thái cửa mỗi 2 giây cho tới khi cửa đóng lại.
  useEffect(() => {
    if (closed) return;
    let disposed = false;
    let pending = false;
    const poll = async () => {
      if (pending) return;
      pending = true;
      try {
        const result = await kioskApi.tempOpenStatus({ stationId, bookingId, sessionToken });
        if (disposed || !result.success) return;
        setDoorState(result.data.doorState);
        if (result.data.closedAgain) setClosed(true);
      } catch {
        /* mất kết nối tạm thời: tiếp tục chờ */
      } finally {
        pending = false;
      }
    };
    void poll();
    const timer = window.setInterval(poll, 2000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [closed, stationId, bookingId, sessionToken]);

  // Đóng cửa xong: đếm ngược rồi quay về màn hình chính.
  useEffect(() => {
    if (!closed) return;
    setCountdown(10);
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onDoneRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [closed]);

  const card = outdoorMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#141b27] border-slate-800 text-slate-100';
  const muted = outdoorMode ? 'text-slate-600' : 'text-slate-400';
  const remaining = Math.max(0, maxCount - usedCount);

  return (
    <div className={`kiosk-enter w-full max-w-2xl border rounded-[28px] p-6 shadow-xl my-auto max-h-full overflow-y-auto space-y-5 ${card}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={`text-xl font-extrabold tracking-tight ${outdoorMode ? 'text-amber-700' : 'text-amber-400'}`}>{tx('tempOpenTitle')}</h2>
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${outdoorMode ? 'bg-amber-100 text-amber-800' : 'bg-amber-500/20 text-amber-300'}`}>
          {tx('tempOpenRemaining', { left: remaining, max: maxCount })}
        </span>
      </div>

      <div className="text-center space-y-2">
        <p className={`text-sm font-semibold ${muted}`}>{tx('tempOpenOpened', { code: lockerCode })}</p>
        <p className="font-mono text-6xl font-extrabold tracking-wider">{lockerCode}</p>
      </div>

      {!closed ? (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl p-4 text-center font-bold ${
            doorState === 'OPEN'
              ? outdoorMode
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
              : outdoorMode
                ? 'bg-sky-50 text-sky-800 border border-sky-200'
                : 'bg-sky-500/10 text-sky-300 border border-sky-500/30'
          }`}
        >
          <p className="text-lg">{doorState === 'OPEN' ? tx('tempOpenDoorOpen') : tx('tempOpenWaiting')}</p>
          <p className={`mt-1 text-sm font-medium ${muted}`}>{tx('tempOpenInstruction')}</p>
        </div>
      ) : (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl p-4 text-center ${
            outdoorMode ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
          }`}
        >
          <p className="text-lg font-extrabold">{tx('tempOpenClosed')}</p>
          <p className="mt-1 text-sm font-semibold">
            {tx('tempOpenKeptUntil', { code: bookingCode, time: formatKioskTime(endAt, kioskLocales[lang]) })}
          </p>
          <p className={`mt-2 text-xs ${muted}`}>{tx('tempOpenReturning', { seconds: countdown })}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onHelp}
          className={`text-xs font-semibold underline-offset-2 hover:underline cursor-pointer ${muted}`}
        >
          {tx('tempOpenHelp')}
        </button>
        <button
          type="button"
          onClick={onDone}
          disabled={!closed && doorState === 'OPEN'}
          className={`px-6 py-3 rounded-2xl font-extrabold text-base transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            outdoorMode ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
          }`}
        >
          {tx('tempOpenDone')}
        </button>
      </div>
    </div>
  );
}
