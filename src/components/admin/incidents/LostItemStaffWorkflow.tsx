import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Camera,
  Upload,
  X,
  Loader2,
  Box,
  KeyRound,
  CheckCircle2,
  Clock,
  ShieldAlert,
  MapPin,
} from 'lucide-react';
import { useT } from '../../../i18n';
import lostItemWorkflowService, { apiErrorMessage } from '../../../api/lostItemWorkflowService';
import type { LostItemCase, ReturnLocker } from '../../../api/lostItemWorkflowService';
import { lostItemStageInfo, normalizeHandoverInput } from '../../../utils/lostItemStages';

function formatTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(/Z|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z');
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
}

/**
 * Bảng thao tác quy trình tìm đồ cho nhân viên: nhận việc → ghi kết quả có ảnh → cất đồ vào tủ trả đồ
 * hoặc xác nhận bàn giao tại quầy bằng mã 6 số.
 */
export default function LostItemStaffWorkflow({
  caseInfo,
  onChanged,
  onMessage,
}: {
  caseInfo: LostItemCase;
  onChanged: () => Promise<void> | void;
  onMessage: (message: string, isError: boolean) => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<string>();
  const [photoError, setPhotoError] = useState('');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [lockers, setLockers] = useState<ReturnLocker[]>();
  const [lockerId, setLockerId] = useState('');
  const [code, setCode] = useState('');
  const stage = caseInfo.stage;
  const info = lostItemStageInfo(stage);

  useEffect(() => {
    setPhoto(undefined);
    setPhotoError('');
    setLocation('');
    setNote('');
    setCode('');
    setLockers(undefined);
    setLockerId('');
  }, [caseInfo.reportId]);

  useEffect(() => {
    if (stage !== 'AWAITING_LOCKER_STOW') return;
    let active = true;
    lostItemWorkflowService
      .getReturnLockers(caseInfo.reportId)
      .then((rows) => {
        if (!active) return;
        setLockers(rows);
        setLockerId((prev) => prev || rows.find((row) => row.isInspectionLocker)?.id || rows[0]?.id || '');
      })
      .catch(() => {
        if (active) setLockers([]);
      });
    return () => {
      active = false;
    };
  }, [caseInfo.reportId, stage]);

  const act = async (action: () => Promise<{ message: string }>) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await action();
      onMessage(t(result.message), false);
      await onChanged();
    } catch (error) {
      const apiMsg = apiErrorMessage(error);
      onMessage(apiMsg ? t(apiMsg) : t('Không lưu được kết quả. Vui lòng thử lại.'), true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-blue-200/80 dark:border-blue-500/30 bg-blue-50/40 dark:bg-blue-500/10 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-on-surface">{t('Quy trình xử lý')}</span>
        {info && <span className={`px-2 py-0.5 rounded-full border text-xs font-bold ${info.cls}`}>{t(info.label)}</span>}
      </div>

      {caseInfo.assignedStaffName && (
        <p className="text-xs text-on-surface-variant">
          {t('Người xử lý: {name}', { name: caseInfo.assignedStaffName })}
          {caseInfo.rejectCount > 0 ? ` · ${t('Khách đã từ chối {count} lần', { count: caseInfo.rejectCount })}` : ''}
        </p>
      )}
      {caseInfo.customerDecision === 'REJECTED' && caseInfo.customerNote && (stage === 'SEARCHING' || stage === 'SUBMITTED') && (
        <p className="text-xs rounded-lg border border-rose-200 bg-rose-50 text-rose-700 px-2.5 py-2">
          {t('Khách phản hồi: {note}', { note: caseInfo.customerNote })}
        </p>
      )}

      {(stage === 'SUBMITTED' || stage === 'SEARCHING') && (
        <div className="space-y-3">
          {stage === 'SUBMITTED' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void act(() => lostItemWorkflowService.claim(caseInfo.reportId))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-container hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <BadgeCheck className="w-3.5 h-3.5" /> {t('Nhận xử lý')}
            </button>
          )}
          <form
            className="space-y-2.5"
            onSubmit={(event) => {
              event.preventDefault();
              if (!photo) {
                setPhotoError(t('Cần ảnh chụp đồ vật JPG/PNG tối đa 500 KB.'));
                return;
              }
              void act(() =>
                lostItemWorkflowService.recordFound(caseInfo.reportId, {
                  photo,
                  storageLocation: location.trim(),
                  note: note.trim() || undefined,
                })
              );
            }}
          >
            <p className="text-xs font-semibold text-on-surface-variant">{t('Đã tìm thấy đồ? Chụp ảnh và ghi nơi cất để khách xác nhận.')}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {photo ? (
                <div className="relative rounded-xl overflow-hidden border border-outline-soft bg-surface-container-lowest">
                  <img src={photo} alt={t('Ảnh đồ vật tìm thấy')} className="w-full h-32 object-contain" />
                  <button
                    type="button"
                    onClick={() => setPhoto(undefined)}
                    className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-slate-900/60 text-white cursor-pointer"
                    aria-label={t('Xóa')}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <label className="h-32 flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-outline-variant bg-surface-container-lowest text-xs text-on-surface-muted cursor-pointer hover:border-blue-400">
                  <Camera className="w-5 h-5 text-primary" />
                  <span className="font-semibold">{t('Chụp / chọn ảnh đồ vật')}</span>
                  <span className="flex items-center gap-1"><Upload className="w-3 h-3" /> JPG / PNG ≤ 500 KB</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    capture="environment"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      setPhotoError('');
                      if (!file) return;
                      if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 500000) {
                        setPhotoError(t('Chọn ảnh JPG hoặc PNG tối đa 500 KB, hoặc bỏ chọn ảnh để tiếp tục.'));
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setPhoto(String(reader.result));
                      reader.onerror = () => setPhotoError(t('Không đọc được ảnh. Chọn lại ảnh.'));
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              )}
              <div className="space-y-2">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={200}
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder={t('Nơi đang cất (VD: Tủ đồ thất lạc quầy lễ tân)')}
                  aria-label={t('Nơi đang cất')}
                  className="w-full border border-outline-variant rounded-xl bg-surface-container-lowest px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t('Ghi chú cho khách (không bắt buộc)')}
                  aria-label={t('Ghi chú cho khách')}
                  className="w-full border border-outline-variant rounded-xl bg-surface-container-lowest px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
            {photoError && <p className="text-xs text-rose-600 font-medium">{photoError}</p>}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                {t('Đã tìm thấy — gửi khách xác nhận')}
              </button>
            </div>
          </form>
        </div>
      )}

      {stage === 'FOUND_AWAITING_CUSTOMER' && (
        <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          {t('Đã gửi ảnh cho khách. Chờ khách xác nhận đúng đồ và chọn cách nhận.')}
        </p>
      )}

      {caseInfo.storageLocation && !['RETURNED', 'NOT_FOUND'].includes(stage) && (
        <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 shrink-0" /> {t('Nơi cất: {location}', { location: caseInfo.storageLocation })}
        </p>
      )}
      {caseInfo.foundPhoto && stage !== 'SEARCHING' && stage !== 'SUBMITTED' && (
        <img src={caseInfo.foundPhoto} alt={t('Ảnh đồ vật tìm thấy')} className="max-h-28 rounded-lg border border-outline-soft bg-surface-container-lowest object-contain" />
      )}

      {stage === 'AWAITING_LOCKER_STOW' && (
        <div className="space-y-2">
          <p className="text-xs text-on-surface-variant">{t('Khách chọn nhận qua tủ. Chọn ô trống để cất đồ; hệ thống mở ô tủ và cấp mã PIN một lần cho khách.')}</p>
          {lockers === undefined ? (
            <p className="text-xs text-on-surface-muted flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" /> {t('Đang tải ô tủ trống…')}</p>
          ) : lockers.length === 0 ? (
            <p className="text-xs text-rose-600">{t('Trạm hiện không còn ô tủ trống, đóng cửa. Thử lại sau hoặc trao đổi khách nhận tại quầy.')}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={t('Ô tủ trả đồ')}
                value={lockerId}
                onChange={(event) => setLockerId(event.target.value)}
                className="border border-outline-variant rounded-xl bg-surface-container-lowest px-3 py-1.5 text-xs text-on-surface"
              >
                {lockers.map((locker) => (
                  <option key={locker.id} value={locker.id}>
                    {locker.lockerCode} · {locker.size}
                    {locker.isInspectionLocker ? ` · ${t('ô khách đã dùng')}` : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy || !lockerId}
                onClick={() => void act(() => lostItemWorkflowService.stow(caseInfo.reportId, lockerId))}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary-container hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Box className="w-3.5 h-3.5" />}
                {t('Mở tủ & cất đồ')}
              </button>
            </div>
          )}
        </div>
      )}

      {stage === 'AWAITING_PICKUP_LOCKER' && (
        <p className="text-xs text-on-surface-variant">
          {t('Đồ đang ở ô {locker} (đơn {code}). Khách nhập mã PIN tại kiosk; yêu cầu tự hoàn tất khi cửa đóng lại. Hạn: {time}.', {
            locker: caseInfo.returnLockerCode ?? '-',
            code: caseInfo.returnBookingCode ?? '-',
            time: formatTime(caseInfo.pickupDeadline),
          })}
        </p>
      )}

      {(stage === 'AWAITING_PICKUP_COUNTER' || stage === 'COUNTER_EXPIRED') && (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void act(() => lostItemWorkflowService.handover(caseInfo.reportId, code));
          }}
        >
          <p className="text-xs text-on-surface-variant">
            {t('Khách nhận tại quầy. Nhập mã bàn giao 6 số khách đọc từ ứng dụng. Hạn: {time}.', { time: formatTime(caseInfo.pickupDeadline) })}
          </p>
          {stage === 'COUNTER_EXPIRED' && (
            <p className="text-xs text-rose-600 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" /> {t('Đã quá hạn nhận tại quầy — xử lý theo quy định tài sản bỏ quên nếu khách không liên hệ.')}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <input
              inputMode="numeric"
              autoComplete="off"
              value={code}
              onChange={(event) => setCode(normalizeHandoverInput(event.target.value))}
              placeholder="000000"
              aria-label={t('Mã bàn giao')}
              className="w-28 border border-outline-variant rounded-xl bg-surface-container-lowest px-3 py-1.5 text-sm font-mono tracking-widest text-on-surface"
            />
            <button
              type="submit"
              disabled={busy || code.length !== 6}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
              {t('Xác nhận bàn giao')}
            </button>
          </div>
        </form>
      )}

      {stage === 'MOVED_TO_ABANDONED' && (
        <p className="text-xs text-rose-700">
          {t('Quá hạn nhận qua tủ — đã lập biên bản {code}, xử lý tiếp ở mục Tài sản bỏ quên (duyệt 4 mắt).', { code: caseInfo.abandonedRecordCode ?? '' })}
        </p>
      )}

      {stage === 'RETURNED' && (
        <p className="text-xs text-blue-700 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" /> {t('Đã trả đồ cho khách lúc {time}.', { time: formatTime(caseInfo.returnedAt) })}
        </p>
      )}
    </div>
  );
}
