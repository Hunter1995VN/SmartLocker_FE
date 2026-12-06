import { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Box,
  XCircle,
  Loader2,
  MapPin,
  Clock,
  AlertTriangle,
  Maximize2,
} from 'lucide-react';
import { useT } from '../../i18n';
import type { LostItemCase } from '../../api/lostItemWorkflowService';
import {
  LOST_ITEM_PROGRESS_STEPS,
  formatPickupCode,
  lostItemProgressIndex,
  lostItemStageInfo,
} from '../../utils/lostItemStages';

function formatTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(/Z|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z');
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
}

/**
 * Tiến trình xử lý một yêu cầu tìm đồ cho khách: xem ảnh nhân viên chụp, xác nhận đúng đồ,
 * chọn nhận qua tủ hoặc tại quầy, xem mã PIN / mã bàn giao.
 */
export default function LostItemCaseProgress({
  caseInfo,
  busy,
  onDecide,
}: {
  caseInfo: LostItemCase;
  busy: boolean;
  onDecide: (body: { accept: boolean; method?: 'LOCKER' | 'COUNTER'; note?: string }) => void;
}) {
  const t = useT();
  const [method, setMethod] = useState<'LOCKER' | 'COUNTER'>('LOCKER');
  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [zoom, setZoom] = useState(false);
  const stage = caseInfo.stage;
  const info = lostItemStageInfo(stage);
  const progress = lostItemProgressIndex(stage);

  return (
    <div className="space-y-3">
      {info && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-500">{t('Bước hiện tại:')}</span>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${info.cls}`}>{t(info.label)}</span>
        </div>
      )}

      {progress >= 0 && (
        <ol className="grid grid-cols-5 gap-1" aria-label={t('Tiến trình tìm đồ')}>
          {LOST_ITEM_PROGRESS_STEPS.map((label, index) => {
            const done = index < progress || (index === progress && stage === 'RETURNED');
            const current = index === progress && stage !== 'RETURNED';
            return (
              <li key={label} className="flex flex-col items-center gap-1 text-center">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                    done
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : current
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-slate-300 text-slate-300'
                  }`}
                >
                  {done ? <CheckCircle2 className="w-4 h-4" /> : <span className="text-[10px] font-bold">{index + 1}</span>}
                </span>
                <span className={`text-[10px] sm:text-[11px] leading-tight ${current ? 'font-bold text-blue-700' : 'text-slate-500'}`}>
                  {t(label)}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {caseInfo.assignedStaffName && ['SEARCHING', 'SUBMITTED'].includes(stage) && (
        <p className="text-xs text-slate-600">
          {t('Nhân viên {name} đang tìm đồ của bạn.', { name: caseInfo.assignedStaffName })}
        </p>
      )}

      {/* Ảnh đồ vật nhân viên tìm thấy */}
      {caseInfo.foundPhoto && !['RETURNED', 'NOT_FOUND', 'DISPOSED'].includes(stage) && (
        <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-violet-800">
            <span>{t('Ảnh đồ vật nhân viên tìm thấy')}</span>
            <button type="button" onClick={() => setZoom((z) => !z)} className="inline-flex items-center gap-1 text-violet-700 hover:underline cursor-pointer">
              <Maximize2 className="w-3 h-3" />
              {zoom ? t('Thu nhỏ') : t('Phóng to')}
            </button>
          </div>
          <img
            src={caseInfo.foundPhoto}
            alt={t('Ảnh đồ vật nhân viên tìm thấy')}
            className={`w-full rounded-lg bg-white object-contain ${zoom ? 'max-h-[480px]' : 'max-h-44'}`}
          />
          {caseInfo.storageLocation && (
            <p className="text-xs text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-violet-600 shrink-0" />
              {t('Đang cất tại: {location}', { location: caseInfo.storageLocation })}
            </p>
          )}
          {caseInfo.foundNote && <p className="text-xs text-slate-600">{caseInfo.foundNote}</p>}
        </div>
      )}

      {/* Khách xác nhận đúng đồ */}
      {stage === 'FOUND_AWAITING_CUSTOMER' && (
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
          <p className="text-sm font-semibold text-slate-800">{t('Đây có đúng là đồ của bạn không?')}</p>
          {!rejecting ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className={`flex items-start gap-2 rounded-xl border p-3 cursor-pointer ${method === 'LOCKER' ? 'border-blue-400 bg-blue-50/60' : 'border-slate-200'}`}>
                  <input type="radio" name={`method-${caseInfo.reportId}`} checked={method === 'LOCKER'} onChange={() => setMethod('LOCKER')} className="mt-0.5" />
                  <span className="text-xs text-slate-700">
                    <span className="flex items-center gap-1 font-bold text-slate-900"><Box className="w-3.5 h-3.5" /> {t('Nhận qua tủ')}</span>
                    {t('Nhân viên cất đồ vào một ô tủ, bạn dùng mã PIN một lần để lấy bất cứ lúc nào trong 72 giờ.')}
                  </span>
                </label>
                <label className={`flex items-start gap-2 rounded-xl border p-3 cursor-pointer ${method === 'COUNTER' ? 'border-blue-400 bg-blue-50/60' : 'border-slate-200'}`}>
                  <input type="radio" name={`method-${caseInfo.reportId}`} checked={method === 'COUNTER'} onChange={() => setMethod('COUNTER')} className="mt-0.5" />
                  <span className="text-xs text-slate-700">
                    <span className="flex items-center gap-1 font-bold text-slate-900"><MapPin className="w-3.5 h-3.5" /> {t('Nhận tại quầy')}</span>
                    {t('Đến quầy nhân viên và đọc mã bàn giao 6 số để nhận đồ trong 72 giờ.')}
                  </span>
                </label>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setRejecting(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <XCircle className="w-3.5 h-3.5" /> {t('Không phải đồ của tôi')}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDecide({ accept: true, method })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {t('Đúng đồ của tôi')}
                </button>
              </div>
            </>
          ) : (
            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                onDecide({ accept: false, note: rejectNote.trim() || undefined });
              }}
            >
              <textarea
                rows={2}
                maxLength={500}
                value={rejectNote}
                onChange={(event) => setRejectNote(event.target.value)}
                placeholder={t('Mô tả thêm điểm khác biệt để nhân viên tìm tiếp (không bắt buộc)')}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <div className="flex justify-end gap-2">
                <button type="button" disabled={busy} onClick={() => setRejecting(false)} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">
                  {t('Quay lại')}
                </button>
                <button type="submit" disabled={busy} className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                  {t('Gửi để nhân viên tìm tiếp')}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {stage === 'AWAITING_LOCKER_STOW' && (
        <p className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 text-xs text-indigo-800">
          {t('Nhân viên đang cất đồ vào tủ trả đồ. Mã PIN mở tủ sẽ hiện tại đây ngay khi sẵn sàng.')}
        </p>
      )}

      {stage === 'AWAITING_PICKUP_LOCKER' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
            <KeyRound className="w-4 h-4" /> {t('Mã PIN mở tủ trả đồ')}
          </div>
          <p className="font-mono text-3xl font-extrabold tracking-widest text-emerald-800" aria-live="polite">
            {caseInfo.pickupPin ? formatPickupCode(caseInfo.pickupPin) : '•••• ••••'}
          </p>
          <ul className="text-xs text-emerald-900 space-y-1">
            <li>{t('Ô tủ: {code} · {station}', { code: caseInfo.returnLockerCode ?? '-', station: caseInfo.stationName ?? '' })}</li>
            {caseInfo.returnBookingCode && <li>{t('Mã đơn trả đồ: {code}', { code: caseInfo.returnBookingCode })}</li>}
            <li>{t('Tại kiosk chọn "Lấy đồ", nhập mã PIN; tủ tự mở và yêu cầu tự hoàn tất khi bạn đóng cửa.')}</li>
          </ul>
          {caseInfo.pickupDeadline && (
            <p className="text-xs font-semibold text-emerald-900 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {t('Hạn lấy đồ: {time}', { time: formatTime(caseInfo.pickupDeadline) })}
            </p>
          )}
        </div>
      )}

      {(stage === 'AWAITING_PICKUP_COUNTER' || stage === 'COUNTER_EXPIRED') && (
        <div className={`rounded-xl border p-4 space-y-2 ${stage === 'COUNTER_EXPIRED' ? 'border-rose-200 bg-rose-50/70' : 'border-emerald-200 bg-emerald-50/70'}`}>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <MapPin className="w-4 h-4" /> {t('Mã bàn giao tại quầy')}
          </div>
          <p className="font-mono text-3xl font-extrabold tracking-widest text-slate-900">
            {caseInfo.handoverCode ? formatPickupCode(caseInfo.handoverCode) : '••• •••'}
          </p>
          <p className="text-xs text-slate-700">
            {t('Đọc mã này cho nhân viên tại {station} để nhận lại đồ.', { station: caseInfo.stationName ?? 'SmartLocker' })}
            {caseInfo.stationAddress ? ` ${caseInfo.stationAddress}` : ''}
          </p>
          {caseInfo.pickupDeadline && (
            <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {t('Hạn nhận đồ: {time}', { time: formatTime(caseInfo.pickupDeadline) })}
            </p>
          )}
          {stage === 'COUNTER_EXPIRED' && (
            <p className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> {t('Đã quá hạn nhận. Vui lòng liên hệ hỗ trợ SmartLocker sớm.')}
            </p>
          )}
        </div>
      )}

      {stage === 'MOVED_TO_ABANDONED' && (
        <p className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-800">
          {t('Đã quá hạn lấy đồ ở tủ. Đồ được lập biên bản {code}; vui lòng liên hệ hỗ trợ để nhận lại.', {
            code: caseInfo.abandonedRecordCode ?? '',
          })}
        </p>
      )}

      {stage === 'RETURNED' && caseInfo.returnedAt && (
        <p className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" /> {t('Đã nhận lại đồ lúc {time}', { time: formatTime(caseInfo.returnedAt) })}
        </p>
      )}
    </div>
  );
}
