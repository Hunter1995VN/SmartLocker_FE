import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PackageSearch,
  RefreshCw,
  Camera,
  Maximize2,
  Eye,
  X,
  AlertCircle,
  CheckCircle2,
  MapPin,
  Box,
  Search,
  UnlockKeyhole,
} from 'lucide-react';
import apiClient from '../../../api/client';
import adminIncidentService from '../../../api/adminIncidentService';
import ModalOverlay from '../../ui/ModalOverlay';
import { useT } from '../../../i18n';
import lostItemWorkflowService from '../../../api/lostItemWorkflowService';
import type { LostItemCase } from '../../../api/lostItemWorkflowService';
import { lostItemStageInfo } from '../../../utils/lostItemStages';
import LostItemStaffWorkflow from './LostItemStaffWorkflow';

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
  embedded?: boolean;
  canUnlock?: boolean;
  externalRefreshSignal?: number;
  onOpenCountChange?: (count: number) => void;
  onRefreshingChange?: (refreshing: boolean) => void;
}

type StatusFilter = 'ALL' | 'OPEN' | 'FOUND' | 'NOT_FOUND' | 'RETURNED';

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  OPEN: { label: 'Chờ kiểm tra', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  FOUND: { label: 'Đã tìm thấy', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  NOT_FOUND: { label: 'Chưa tìm thấy', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  RETURNED: { label: 'Đã trả khách', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
};

const FILTER_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'OPEN', label: 'Chờ kiểm tra' },
  { key: 'FOUND', label: 'Đã tìm thấy' },
  { key: 'RETURNED', label: 'Đã trả khách' },
  { key: 'NOT_FOUND', label: 'Chưa tìm thấy' },
];

export default function LostItemQueue({
  onChanged,
  embedded = false,
  canUnlock = false,
  externalRefreshSignal = 0,
  onOpenCountChange,
  onRefreshingChange,
}: LostItemQueueProps) {
  const t = useT();
  const [items, setItems] = useState<Report[]>([]);
  const [cases, setCases] = useState<Record<string, LostItemCase>>({});
  const [selected, setSelected] = useState<Report | undefined>();
  const [status, setStatus] = useState('NOT_FOUND');
  const [response, setResponse] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [unlockReason, setUnlockReason] = useState('');
  const [unlockBusy, setUnlockBusy] = useState(false);

  const onOpenCountChangeRef = useRef(onOpenCountChange);
  const onRefreshingChangeRef = useRef(onRefreshingChange);
  const prevRefreshSignalRef = useRef(externalRefreshSignal);

  useEffect(() => {
    onOpenCountChangeRef.current = onOpenCountChange;
  }, [onOpenCountChange]);

  useEffect(() => {
    onRefreshingChangeRef.current = onRefreshingChange;
  }, [onRefreshingChange]);

  useEffect(() => {
    onRefreshingChangeRef.current?.(loading);
  }, [loading]);

  const selectItem = useCallback((item: Report) => {
    setSelected(item);
    setResponse(item.staffResponse || '');
    setStatus(item.status === 'OPEN' ? 'NOT_FOUND' : item.status);
  }, []);

  const applyReports = useCallback(
    (rows: Report[]) => {
      setItems(rows);
      onOpenCountChangeRef.current?.(rows.filter((r) => r.status === 'OPEN').length);
      setSelected((prev) => {
        const nextSelected = prev
          ? rows.find((r) => r.id === prev.id) ?? rows[0]
          : rows.find((r) => r.status === 'OPEN') ?? rows[0];
        if (nextSelected && (!prev || prev.id !== nextSelected.id)) {
          setResponse(nextSelected.staffResponse || '');
          setStatus(nextSelected.status === 'OPEN' ? 'NOT_FOUND' : nextSelected.status);
        }
        return nextSelected;
      });
      setIsError(false);
    },
    []
  );

  const loadCases = useCallback(async () => {
    try {
      const list = await lostItemWorkflowService.getStaffCases();
      setCases(Object.fromEntries(list.map((item) => [item.reportId, item])));
    } catch {
      /* Backend chưa có quy trình mới: dùng giao diện phản hồi cũ */
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await loadCases();
      const rows = (await apiClient.get<Report[]>('/api/admin/traveler-support/lost-items')).data;
      applyReports(rows);
    } catch {
      setIsError(true);
      setMessage(t('Không tải được yêu cầu tìm đồ.'));
    } finally {
      setLoading(false);
    }
  }, [applyReports, loadCases, t]);

  useEffect(() => {
    let active = true;
    void loadCases();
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
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyReports, loadCases, t]);

  useEffect(() => {
    if (externalRefreshSignal > prevRefreshSignalRef.current) {
      prevRefreshSignalRef.current = externalRefreshSignal;
      void refresh();
    }
  }, [externalRefreshSignal, refresh]);

  const openCount = useMemo(() => items.filter((i) => i.status === 'OPEN').length, [items]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (item.bookingCode || '').toLowerCase().includes(q) ||
        (item.stationName || '').toLowerCase().includes(q) ||
        (item.lockerCode || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [items, statusFilter, searchQuery]);

  const activeSelected = useMemo(() => {
    if (!visibleItems.length) return undefined;
    return visibleItems.find((r) => r.id === selected?.id) ?? visibleItems[0];
  }, [visibleItems, selected]);

  // Khi Backend có quy trình mới: "Đã tìm thấy"/"Đã trả khách" đi qua bảng quy trình; form cũ chỉ dùng để báo không tìm thấy.
  const workflowCase = activeSelected ? cases[activeSelected.id] : undefined;
  const legacyFormOpen = !workflowCase || ['SUBMITTED', 'SEARCHING'].includes(workflowCase.stage);

  return (
    <>
      <section
        className="bg-surface-container-lowest rounded-2xl border border-outline-soft shadow-xs p-4 sm:p-5 space-y-4"
        aria-label={t('Yêu cầu tìm đồ thất lạc')}
      >
        {/* Header (thu gọn khi nhúng trong Hub để tránh lặp nút tải lại) */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/70 flex items-center justify-center shrink-0">
              <PackageSearch className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-on-surface tracking-tight">
                  {t('Yêu cầu tìm đồ thất lạc')}
                </h2>
                {openCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold tabular-nums">
                    {t('{count} chờ kiểm tra', { count: openCount })}
                  </span>
                )}
              </div>
              <p className="text-xs text-on-surface-muted">
                {t('Kiểm tra ảnh đồ vật khách báo quên sau khi lấy đồ và phản hồi kết quả xử lý.')}
              </p>
            </div>
          </div>

          {!embedded && (
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-xs text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low transition disabled:opacity-50 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
              {t('Tải lại')}
            </button>
          )}
        </div>

        {/* Status Filter + Quick Search */}
        {items.length > 0 && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-1 bg-surface-container-low dark:bg-slate-800/80 border border-outline-soft rounded-xl p-1">
              {FILTER_OPTIONS.map((opt) => {
                const count =
                  opt.key === 'ALL' ? items.length : items.filter((i) => i.status === opt.key).length;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setStatusFilter(opt.key)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      statusFilter === opt.key
                        ? 'bg-primary-container text-white shadow-2xs'
                        : 'text-on-surface-variant hover:bg-surface-container-lowest/80 dark:hover:bg-slate-700/60 hover:text-on-surface'
                    }`}
                  >
                    <span>{t(opt.label)}</span>
                    <span
                      className={`tabular-nums ${
                        statusFilter === opt.key ? 'text-blue-100' : 'text-on-surface-muted'
                      }`}
                    >
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-3.5 h-3.5 text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Tìm mã đơn, ô tủ, mô tả...')}
                aria-label={t('Tìm yêu cầu tìm đồ thất lạc')}
                className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-surface-container-low dark:bg-slate-900/60 border border-outline-soft text-xs text-on-surface placeholder:text-on-surface-muted focus:bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('Xóa từ khóa tìm kiếm')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-on-surface-muted hover:text-on-surface cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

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
          <p className="py-8 text-center text-xs text-on-surface-muted">{t('Chưa có yêu cầu tìm đồ thất lạc.')}</p>
        ) : visibleItems.length === 0 && !loading ? (
          <p className="py-8 text-center text-xs text-on-surface-muted">
            {t('Không có yêu cầu nào khớp bộ lọc hiện tại.')}
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* List column */}
            <div className="lg:col-span-5 space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {visibleItems.map((item) => {
                const badge = lostItemStageInfo(cases[item.id]?.stage) ??
                  STATUS_BADGE[item.status] ?? {
                    label: item.status,
                    cls: 'bg-slate-100 text-slate-700 border-slate-200',
                  };
                const isSelected = activeSelected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={'lost-report-' + item.id}
                    onClick={() => selectItem(item)}
                    className={`w-full text-left rounded-xl border p-3 transition cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-500/15 border-blue-300 dark:border-blue-500/45 ring-1 ring-inset ring-blue-300/60 dark:ring-blue-500/35'
                        : 'bg-surface-container-low/60 border-outline-soft hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-on-surface font-mono">{item.bookingCode}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-xs font-bold ${badge.cls}`}>
                        {t(badge.label)}
                      </span>
                    </div>
                    <p className="text-xs text-on-surface-variant line-clamp-2">{item.description}</p>
                    <div className="flex items-center justify-between gap-2 text-xs text-on-surface-muted">
                      <span className="truncate">
                        {item.stationName || t('Trạm SmartLocker')}
                        {item.lockerCode ? ` · ${t('Ô {code}', { code: item.lockerCode })}` : ''}
                      </span>
                      {item.photo && (
                        <span className="inline-flex items-center gap-1 text-primary font-semibold shrink-0">
                          <Camera className="w-3.5 h-3.5" /> {t('Có ảnh')}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Detail column */}
            {activeSelected && (
              <div className="lg:col-span-7 space-y-3">
              {cases[activeSelected.id] && (
                <LostItemStaffWorkflow
                  caseInfo={cases[activeSelected.id]}
                  onChanged={async () => {
                    await refresh();
                    onChanged?.();
                  }}
                  onMessage={(text, error) => {
                    setIsError(error);
                    setMessage(text);
                  }}
                />
              )}
              <form
                className="rounded-xl border border-outline-soft bg-surface-container-low/55 dark:bg-slate-900/45 p-4 space-y-3.5"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (busy) return;
                  setBusy(true);
                  setMessage('');
                  setIsError(false);
                  try {
                    await apiClient.post(`/api/admin/traveler-support/lost-items/${activeSelected.id}`, {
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
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-outline-soft">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant">
                    <span className="font-bold text-on-surface font-mono">{t('Đơn {code}', { code: activeSelected.bookingCode })}</span>
                    {activeSelected.stationName && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-on-surface-muted" />
                        {activeSelected.stationName}
                      </span>
                    )}
                    {activeSelected.lockerCode && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Box className="w-3.5 h-3.5 text-on-surface-muted" />
                        {t('Ô {code}', { code: activeSelected.lockerCode })}
                      </span>
                    )}
                  </div>
                  {canUnlock && activeSelected.lockerId && activeSelected.status !== 'RETURNED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setUnlockReason(
                          t('Mở khóa kiểm tra đồ thất lạc đơn {code}', { code: activeSelected.bookingCode })
                        );
                        setUnlockOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold transition cursor-pointer shrink-0"
                    >
                      <UnlockKeyhole className="w-3.5 h-3.5" />
                      <span>{t('Mở khóa tủ kiểm tra')}</span>
                    </button>
                  )}
                </div>

                <p className="text-xs text-on-surface-variant leading-relaxed whitespace-pre-line bg-surface-container-lowest p-3 rounded-xl border border-outline-soft">
                  {activeSelected.description}
                </p>

                {activeSelected.photo ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-on-surface-variant flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-primary" />
                        {t('Ảnh đồ vật khách gửi')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(activeSelected.photo || null)}
                        className="text-xs text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" />
                        {t('Phóng to ảnh')}
                      </button>
                    </div>
                    <div
                      onClick={() => setLightboxPhoto(activeSelected.photo || null)}
                      className="relative rounded-xl overflow-hidden border border-outline-soft bg-surface-container-lowest flex items-center justify-center max-h-44 cursor-pointer group"
                    >
                      <img
                        loading="lazy"
                        decoding="async"
                        src={activeSelected.photo}
                        alt={t('Ảnh đồ vật khách báo quên')}
                        className="w-full h-auto max-h-44 object-contain"
                      />
                      <div className="absolute inset-0 bg-slate-900/35 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold gap-1.5 backdrop-blur-[1px]">
                        <Eye className="w-4 h-4" />
                        <span>{t('Bấm để xem ảnh đầy đủ')}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-on-surface-muted italic">{t('Khách hàng không đính kèm ảnh minh họa.')}</p>
                )}

                {legacyFormOpen && (
                <>
                {workflowCase && (
                  <p className="text-xs font-semibold text-on-surface-variant pt-1">
                    {t('Không tìm thấy đồ? Gửi kết quả kiểm tra cho khách:')}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <label className="block text-xs font-semibold text-on-surface-variant space-y-1">
                    <span>{t('Kết quả')}</span>
                    <select
                      aria-label={t('Kết quả')}
                      disabled={activeSelected.status === 'RETURNED'}
                      className="w-full border border-outline-variant rounded-xl bg-surface-container-lowest dark:bg-slate-900/70 px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      <option value="FOUND" disabled={!!workflowCase}>{t('Đã tìm thấy')}</option>
                      <option value="NOT_FOUND">{t('Chưa tìm thấy')}</option>
                      <option
                        value="RETURNED"
                        disabled={!!workflowCase || (activeSelected.status !== 'FOUND' && activeSelected.status !== 'RETURNED')}
                      >
                        {t('Đã trả khách')}
                      </option>
                    </select>
                  </label>

                  <label className="block sm:col-span-2 text-xs font-semibold text-on-surface-variant space-y-1">
                    <span>{t('Phản hồi cho khách')}</span>
                    <textarea
                      aria-label={t('Phản hồi cho khách')}
                      disabled={activeSelected.status === 'RETURNED'}
                      rows={2}
                      required
                      maxLength={2000}
                      placeholder={t('Nhập ghi chú kiểm tra thực tế hoặc hướng dẫn khách nhận lại đồ...')}
                      className="w-full border border-outline-variant rounded-xl bg-surface-container-lowest dark:bg-slate-900/70 px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      value={response}
                      onChange={(e) => setResponse(e.target.value)}
                    />
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busy || activeSelected.status === 'RETURNED' || (!!workflowCase && !legacyFormOpen)}
                    className="bg-primary-container hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl px-4 py-2 transition cursor-pointer"
                  >
                    {busy ? t('Đang lưu...') : t('Lưu kết quả')}
                  </button>
                </div>
                </>
                )}
              </form>
              </div>
            )}
          </div>
        )}
      </section>

      {unlockOpen && activeSelected?.lockerId && (
        <ModalOverlay onClose={() => !unlockBusy && setUnlockOpen(false)}>
          <div className="bg-surface-container-lowest border border-outline-soft rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-outline-soft bg-surface-container-low/70 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <UnlockKeyhole className="w-4 h-4 text-amber-600 shrink-0" />
                <h2 className="text-base font-extrabold text-on-surface">
                  {t('Mở khóa tủ kiểm tra đồ thất lạc')}
                </h2>
              </div>
              <button
                type="button"
                disabled={unlockBusy}
                onClick={() => setUnlockOpen(false)}
                aria-label={t('Đóng')}
                className="p-1.5 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              className="p-5 space-y-4 text-xs"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!activeSelected.lockerId || unlockBusy) return;
                const reason = unlockReason.trim();
                if (reason.length < 5) {
                  setIsError(true);
                  setMessage(t('Lý do mở khóa cần tối thiểu 5 ký tự.'));
                  return;
                }
                setUnlockBusy(true);
                setMessage('');
                setIsError(false);
                try {
                  const res = await adminIncidentService.directRemoteUnlockLocker(
                    activeSelected.lockerId,
                    { reason }
                  );
                  if (res.success) {
                    setMessage(
                      t('Đã phát lệnh mở khóa ô tủ {code} để kiểm tra.', {
                        code: activeSelected.lockerCode || activeSelected.bookingCode,
                      })
                    );
                    setUnlockOpen(false);
                  } else {
                    setIsError(true);
                    setMessage(res.message || t('Không thể mở khóa ô tủ.'));
                  }
                } catch {
                  setIsError(true);
                  setMessage(t('Lỗi kết nối khi phát lệnh mở khóa ô tủ.'));
                } finally {
                  setUnlockBusy(false);
                }
              }}
            >
              <div className="p-3 rounded-xl bg-surface-container-low border border-outline-soft space-y-1">
                <p className="text-on-surface-variant">
                  {t('Đơn {code}', { code: activeSelected.bookingCode })} ·{' '}
                  <strong className="font-mono text-on-surface">
                    {activeSelected.lockerCode || activeSelected.lockerId}
                  </strong>
                </p>
                <p className="text-on-surface-muted">
                  {t('Thao tác sẽ phát lệnh mở chốt MQTT và ghi vào nhật ký hệ thống.')}
                </p>
              </div>
              <label className="block font-bold text-on-surface-variant space-y-1">
                <span>{t('Lý do mở khóa kiểm tra *')}</span>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={unlockReason}
                  onChange={(e) => setUnlockReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-slate-900/60 text-on-surface focus:outline-none focus:ring-2 focus:ring-amber-500/25"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-outline-soft">
                <button
                  type="button"
                  disabled={unlockBusy}
                  onClick={() => setUnlockOpen(false)}
                  className="px-4 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface-variant font-semibold hover:bg-surface-container-low cursor-pointer"
                >
                  {t('Hủy')}
                </button>
                <button
                  type="submit"
                  disabled={unlockBusy || unlockReason.trim().length < 5}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {unlockBusy ? t('Đang gửi lệnh...') : t('Xác nhận mở khóa')}
                </button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}

      {lightboxPhoto && (
        <ModalOverlay onClose={() => setLightboxPhoto(null)} closeOnBackdrop scrim="dark">
          <div
            className="relative max-w-4xl max-h-[90vh] bg-surface-container-lowest border border-outline-soft rounded-2xl overflow-hidden shadow-2xl p-2 w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b border-outline-soft">
              <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-primary" />
                {t('Ảnh đồ vật khách báo quên')}
              </span>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container-low transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 flex items-center justify-center overflow-auto max-h-[78vh] bg-surface-container-low rounded-xl">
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
