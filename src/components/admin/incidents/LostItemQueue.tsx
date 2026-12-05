import { useCallback, useEffect, useState } from 'react';
import { PackageSearch, RefreshCw, Camera, Maximize2, Eye, X, AlertCircle, CheckCircle2, MapPin, Box } from 'lucide-react';
import apiClient from '../../../api/client';
import ModalOverlay from '../../ui/ModalOverlay';
import { useT } from '../../../i18n';

interface Report {
  id: string;
  bookingId?: string;
  bookingCode: string;
  stationId: string;
  stationName?: string | null;
  lockerId: string | null;
  lockerCode?: string | null;
  description: string;
  photo?: string | null;
  status: string;
  staffResponse?: string | null;
  createdAt?: string;
}

interface LostItemQueueProps {
  onChanged?: () => void;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  OPEN: { label: 'Chờ kiểm tra', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  FOUND: { label: 'Đã tìm thấy', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  NOT_FOUND: { label: 'Chưa tìm thấy', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  RETURNED: { label: 'Đã trả khách', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
};

export default function LostItemQueue({ onChanged }: LostItemQueueProps) {
  const t = useT();
  const [items, setItems] = useState<Report[]>([]);
  const [selected, setSelected] = useState<Report | undefined>();
  const [status, setStatus] = useState('NOT_FOUND');
  const [response, setResponse] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);

  const selectItem = (item: Report) => {
    setSelected(item);
    setResponse(item.staffResponse || '');
    setStatus(item.status === 'OPEN' ? 'NOT_FOUND' : item.status);
  };

  const applyReports = useCallback((rows: Report[]) => {
    setItems(rows);
    setSelected((prev) => {
      if (!prev) return rows.find((r) => r.status === 'OPEN') ?? rows[0];
      return rows.find((r) => r.id === prev.id) ?? rows[0];
    });
    setIsError(false);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const rows = (await apiClient.get<Report[]>('/api/admin/traveler-support/lost-items')).data;
      applyReports(rows);
    } catch {
      setIsError(true);
      setMessage(t('Không tải được yêu cầu tìm đồ.'));
    } finally {
      setLoading(false);
    }
  }, [applyReports, t]);

  useEffect(() => {
    let active = true;
    apiClient
      .get<Report[]>('/api/admin/traveler-support/lost-items')
      .then((res) => {
        if (active) applyReports(res.data);
      })
      .catch(() => {
        if (active) {
          setIsError(true);
          setMessage(t('Không tải được yêu cầu tìm đồ.'));
        }
      });
    return () => {
      active = false;
    };
  }, [applyReports, t]);

  const openCount = items.filter((i) => i.status === 'OPEN').length;

  return (
    <>
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4" aria-label={t('Yêu cầu tìm đồ thất lạc')}>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/70 flex items-center justify-center shrink-0">
              <PackageSearch className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                  {t('Yêu cầu tìm đồ thất lạc')}
                </h2>
                {openCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold tabular-nums">
                    {t('{count} chờ xử lý', { count: openCount })}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                {t('Kiểm tra ảnh đồ vật khách báo quên sau khi lấy đồ và phản hồi kết quả xử lý.')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-xs text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
            {t('Tải lại')}
          </button>
        </div>

        {message && (
          <p
            role="status"
            className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
              isError
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {isError ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            {message}
          </p>
        )}

        {items.length === 0 && !loading ? (
          <p className="py-4 text-center text-xs text-slate-500">{t('Chưa có yêu cầu tìm đồ thất lạc.')}</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* List column */}
            <div className="lg:col-span-5 space-y-2 max-h-80 overflow-y-auto pr-1">
              {items.map((item) => {
                const badge = STATUS_BADGE[item.status] ?? {
                  label: item.status,
                  cls: 'bg-slate-100 text-slate-700 border-slate-200',
                };
                const isSelected = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={'lost-report-' + item.id}
                    onClick={() => selectItem(item)}
                    className={`w-full text-left rounded-xl border p-3 transition cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-300 shadow-2xs'
                        : 'bg-slate-50/60 border-slate-200/80 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 font-mono">{item.bookingCode}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${badge.cls}`}>
                        {t(badge.label)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="truncate">
                        {item.stationName || t('Trạm SmartLocker')}
                        {item.lockerCode ? ` · ${t('Ô {code}', { code: item.lockerCode })}` : ''}
                      </span>
                      {item.photo && (
                        <span className="inline-flex items-center gap-1 text-blue-600 font-semibold shrink-0">
                          <Camera className="w-3 h-3" /> {t('Có ảnh')}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Detail column */}
            {selected && (
              <form
                className="lg:col-span-7 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-3"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (busy) return;
                  setBusy(true);
                  setMessage('');
                  setIsError(false);
                  try {
                    await apiClient.post(`/api/admin/traveler-support/lost-items/${selected.id}`, {
                      status,
                      response,
                    });
                    setMessage(t('Đã gửi kết quả cho khách.'));
                    await refresh();
                    onChanged?.();
                  } catch {
                    setIsError(true);
                    setMessage(t('Không lưu được kết quả. Vui lòng thử lại.'));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="font-bold text-slate-900 font-mono">{t('Đơn {code}', { code: selected.bookingCode })}</span>
                    {selected.stationName && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {selected.stationName}
                      </span>
                    )}
                    {selected.lockerCode && (
                      <span className="inline-flex items-center gap-1">
                        <Box className="w-3.5 h-3.5 text-slate-400" />
                        {t('Ô {code}', { code: selected.lockerCode })}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-white p-3 rounded-xl border border-slate-200/70">
                  {selected.description}
                </p>

                {selected.photo ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-blue-600" />
                        {t('Ảnh đồ vật khách gửi')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(selected.photo || null)}
                        className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" />
                        {t('Phóng to ảnh')}
                      </button>
                    </div>
                    <div
                      onClick={() => setLightboxPhoto(selected.photo || null)}
                      className="relative rounded-xl overflow-hidden border border-slate-200/90 bg-white flex items-center justify-center max-h-56 cursor-pointer group"
                    >
                      <img
                        loading="lazy"
                        decoding="async"
                        src={selected.photo}
                        alt={t('Ảnh đồ vật khách báo quên')}
                        className="w-full h-auto max-h-56 object-contain"
                      />
                      <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold gap-1.5 backdrop-blur-[1px]">
                        <Eye className="w-4 h-4" />
                        <span>{t('Bấm để xem ảnh đầy đủ')}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">{t('Khách hàng không đính kèm ảnh minh họa.')}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <label className="block text-xs font-semibold text-slate-700 space-y-1">
                    <span>{t('Kết quả')}</span>
                    <select
                      aria-label={t('Kết quả')}
                      disabled={selected.status === 'RETURNED'}
                      className="w-full border border-slate-200 rounded-xl bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      <option value="FOUND">{t('Đã tìm thấy')}</option>
                      <option value="NOT_FOUND">{t('Chưa tìm thấy')}</option>
                      <option
                        value="RETURNED"
                        disabled={selected.status !== 'FOUND' && selected.status !== 'RETURNED'}
                      >
                        {t('Đã trả khách')}
                      </option>
                    </select>
                  </label>

                  <label className="block sm:col-span-2 text-xs font-semibold text-slate-700 space-y-1">
                    <span>{t('Phản hồi cho khách')}</span>
                    <textarea
                      aria-label={t('Phản hồi cho khách')}
                      disabled={selected.status === 'RETURNED'}
                      rows={2}
                      required
                      maxLength={2000}
                      placeholder={t('Nhập ghi chú kiểm tra thực tế hoặc hướng dẫn khách nhận lại đồ...')}
                      className="w-full border border-slate-200 rounded-xl bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      value={response}
                      onChange={(e) => setResponse(e.target.value)}
                    />
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busy || selected.status === 'RETURNED'}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl px-4 py-2 transition cursor-pointer"
                  >
                    {busy ? t('Đang lưu...') : t('Lưu kết quả')}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      {lightboxPhoto && (
        <ModalOverlay onClose={() => setLightboxPhoto(null)} closeOnBackdrop scrim="dark">
          <div
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl p-2 w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-blue-600" />
                {t('Ảnh đồ vật khách báo quên')}
              </span>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 flex items-center justify-center overflow-auto max-h-[78vh] bg-slate-900/5 rounded-xl">
              <img
                loading="lazy"
                decoding="async"
                src={lightboxPhoto}
                alt={t('Ảnh đồ vật khách báo quên')}
                className="max-h-[75vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </ModalOverlay>
      )}
    </>
  );
}
