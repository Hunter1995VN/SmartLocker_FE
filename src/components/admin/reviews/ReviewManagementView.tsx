import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Eye, EyeOff, Flag, RefreshCw, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { getApiErrorMessage } from '../../../api/client';
import { stationReviewService } from '../../../api/stationReviewService';
import type { AdminReview, ReviewFilter, ReviewPage, ReviewReport } from '../../../api/stationReviewService';
import ReviewCriteria from '../../booking/ReviewCriteria';
import ReviewStars from '../../booking/ReviewStars';
import StationRatingSummary from '../incidents/StationRatingSummary';
import { useLanguage, useT } from '../../../i18n';

const filters: { id: ReviewFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'reported', label: 'Có báo cáo chờ xử lý' },
  { id: 'visible', label: 'Đang hiển thị' },
  { id: 'hidden', label: 'Đã ẩn' },
];
const control = 'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50';
const dateTimeVi = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const dateTimeEn = new Intl.DateTimeFormat('en-US', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const displayDate = (value: string, lang: 'VI' | 'EN') => (lang === 'EN' ? dateTimeEn : dateTimeVi).format(new Date(value));

function Pagination({ label, page, total, onChange }: { label: string; page: number; total: number; onChange: (page: number) => void }) {
  const t = useT();
  if (total < 2) return null;
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-end gap-3 text-sm">
      <button type="button" className={control} disabled={page <= 1} onClick={() => onChange(page - 1)}>{t('Trang trước')}</button>
      <span>{t('Trang {page} / {total}', { page, total })}</span>
      <button type="button" className={control} disabled={page >= total} onClick={() => onChange(page + 1)}>{t('Trang sau')}</button>
    </nav>
  );
}

function ReviewReports({ id, onResolved }: { id: string; onResolved: () => void }) {
  const t = useT();
  const { lang } = useLanguage();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ReviewPage<ReviewReport> | null>(null);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const request = new AbortController();
    stationReviewService.reports(id, page, request.signal).then(data => {
      if (!request.signal.aborted) setResult(data);
    }).catch(err => {
      if (!request.signal.aborted) setLoadError(getApiErrorMessage(err, t('Không tải được báo cáo.')));
    });
    return () => request.abort();
  }, [id, page, retry, t]);

  async function resolve(reportId: string) {
    setBusy(reportId);
    setActionError('');
    try {
      await stationReviewService.resolve(id, reportId);
      setPage(1);
      setResult(null);
      setRetry(n => n + 1);
      onResolved();
    } catch (err) {
      setActionError(getApiErrorMessage(err, t('Không cập nhật được báo cáo.')));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-label={t('Báo cáo của đánh giá')} className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      {loadError && <p role="alert" className="text-sm text-rose-700">{loadError} <button type="button" className="font-semibold underline" onClick={() => { setLoadError(''); setRetry(n => n + 1); }}>{t('Thử lại')}</button></p>}
      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError}</p>}
      {!result && !loadError && <p role="status" className="text-sm text-slate-600">{t('Đang tải báo cáo…')}</p>}
      {result?.count === 0 && <p className="text-sm text-slate-600">{t('Chưa có báo cáo.')}</p>}
      {result && (
        <>
          <ul className="divide-y divide-slate-200">
            {result.items.map(report => (
              <li key={report.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-slate-800">{report.reason}</p>
                  <time dateTime={report.createdAt} className="mt-1 block text-xs text-slate-600">{displayDate(report.createdAt, lang)}</time>
                </div>
                {report.resolvedAt
                  ? <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">{t('Đã xử lý')}</span>
                  : <button type="button" className={control} disabled={busy !== null} onClick={() => void resolve(report.id)}>
                      {busy === report.id ? t('Đang lưu…') : t('Đánh dấu đã xử lý')}
                    </button>}
              </li>
            ))}
          </ul>
          <Pagination label={t('Phân trang báo cáo')} page={page} total={Math.ceil(result.count / result.pageSize)} onChange={next => {
            if (busy) return;
            setResult(null);
            setPage(next);
          }} />
        </>
      )}
    </section>
  );
}

type ReviewSort = 'newest' | 'oldest' | 'stars-asc' | 'stars-desc' | 'reports-desc';

const CLIENT_PAGE_SIZE = 12;
const MAX_ALL_PAGES_FETCH = 20;

export default function ReviewManagementView() {
  const t = useT();
  const { lang } = useLanguage();
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [starFilter, setStarFilter] = useState<string>('ALL');
  const [stationFilter, setStationFilter] = useState<string>('ALL');
  const [sizeFilter, setSizeFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<ReviewSort>('newest');
  const [summaryStations, setSummaryStations] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ReviewPage<AdminReview> | null>(null);
  const [allItems, setAllItems] = useState<AdminReview[] | null>(null);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const hasClientFilters = Boolean(
    searchQuery.trim() ||
    starFilter !== 'ALL' ||
    stationFilter !== 'ALL' ||
    sizeFilter !== 'ALL' ||
    dateFrom ||
    dateTo ||
    sortBy !== 'newest'
  );

  const hasAnyFilter = hasClientFilters || filter !== 'all';

  useEffect(() => {
    const request = new AbortController();
    let active = true;

    async function fetchData() {
      try {
        if (!hasClientFilters) {
          const data = await stationReviewService.adminReviews(filter, page, request.signal);
          if (!active || request.signal.aborted) return;
          if (page > 1 && data.items.length === 0) {
            setPage(Math.max(1, Math.ceil(data.count / data.pageSize)));
            return;
          }
          setResult(data);
          setAllItems(null);
          setLoading(false);
          return;
        }

        // Khi có bộ lọc/sắp xếp nâng cao, nạp đầy đủ các trang của trạng thái hiện tại để lọc chính xác toàn bộ dữ liệu.
        const first = await stationReviewService.adminReviews(filter, 1, request.signal);
        if (!active || request.signal.aborted) return;
        const totalPages = Math.min(MAX_ALL_PAGES_FETCH, Math.max(1, Math.ceil(first.count / Math.max(1, first.pageSize))));
        let combined = [...first.items];
        if (totalPages > 1) {
          const rest = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              stationReviewService.adminReviews(filter, i + 2, request.signal)
            )
          );
          if (!active || request.signal.aborted) return;
          for (const chunk of rest) {
            combined = combined.concat(chunk.items);
          }
        }
        setResult(first);
        setAllItems(combined);
        setLoading(false);
      } catch (err) {
        if (!active || request.signal.aborted) return;
        setResult(null);
        setAllItems(null);
        setError(getApiErrorMessage(err, tRef.current('Không tải được danh sách đánh giá.')));
        setLoading(false);
      }
    }

    void fetchData();
    return () => {
      active = false;
      request.abort();
    };
  }, [filter, page, retry, hasClientFilters]);

  function refresh() {
    setError('');
    setLoading(true);
    setRetry(n => n + 1);
  }

  function changeList(nextFilter: ReviewFilter, nextPage: number) {
    if (nextFilter === filter && nextPage === page) return;
    setError('');
    setNotice('');
    setExpanded(null);
    setLoading(true);
    setResult(null);
    setAllItems(null);
    setFilter(nextFilter);
    setPage(nextPage);
  }

  const resetAllFilters = useCallback(() => {
    setSearchQuery('');
    setStarFilter('ALL');
    setStationFilter('ALL');
    setSizeFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setSortBy('newest');
    if (filter !== 'all' || page !== 1) {
      setError('');
      setNotice('');
      setExpanded(null);
      setLoading(true);
      setResult(null);
      setAllItems(null);
      setFilter('all');
      setPage(1);
    }
  }, [filter, page]);

  const stationOptions = useMemo(() => {
    const names = new Set<string>(summaryStations);
    for (const r of (allItems ?? result?.items ?? [])) {
      if (r.stationName) names.add(r.stationName);
    }
    if (stationFilter !== 'ALL') names.add(stationFilter);
    return Array.from(names).sort((a, b) => a.localeCompare(b, lang === 'EN' ? 'en' : 'vi'));
  }, [summaryStations, allItems, result, stationFilter, lang]);

  const filteredReviews = useMemo(() => {
    const list = allItems ?? result?.items ?? [];
    const q = searchQuery.trim().toLowerCase();
    const fromTime = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTime = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    const filtered = list.filter(r => {
      if (starFilter !== 'ALL' && r.stars !== Number(starFilter)) return false;
      if (stationFilter !== 'ALL' && r.stationName !== stationFilter) return false;
      if (sizeFilter !== 'ALL' && r.lockerSize !== sizeFilter) return false;
      if (fromTime !== null || toTime !== null) {
        const ts = new Date(r.createdAt).getTime();
        if (!Number.isFinite(ts)) return false;
        if (fromTime !== null && ts < fromTime) return false;
        if (toTime !== null && ts > toTime) return false;
      }
      if (q) {
        const hay = `${r.stationName} ${r.bookingCode} ${r.comment ?? ''} ${r.criteria ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'newest') return filtered;
    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === 'stars-asc') return a.stars - b.stars || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === 'stars-desc') return b.stars - a.stars || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === 'reports-desc') return b.pendingReports - a.pendingReports || b.reports - a.reports;
      return 0;
    });
  }, [allItems, result, searchQuery, starFilter, stationFilter, sizeFilter, dateFrom, dateTo, sortBy]);

  const totalPages = hasClientFilters
    ? Math.max(1, Math.ceil(filteredReviews.length / CLIENT_PAGE_SIZE))
    : Math.max(1, Math.ceil((result?.count ?? 0) / Math.max(1, result?.pageSize ?? CLIENT_PAGE_SIZE)));
  const safePage = Math.min(page, totalPages);
  const displayedReviews = hasClientFilters
    ? filteredReviews.slice((safePage - 1) * CLIENT_PAGE_SIZE, safePage * CLIENT_PAGE_SIZE)
    : filteredReviews;
  const totalCountDisplay = hasClientFilters ? filteredReviews.length : (result?.count ?? 0);

  async function changeVisibility(review: AdminReview) {
    setBusy(review.id);
    setError('');
    setNotice('');
    try {
      await stationReviewService.setVisibility(review.id, !review.isHidden);
      setNotice(review.isHidden ? t('Đã hiển thị lại đánh giá.') : t('Đã ẩn đánh giá khỏi trang công khai.'));
      refresh();
    } catch (err) {
      setError(getApiErrorMessage(err, t('Không cập nhật được trạng thái đánh giá.')));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="space-y-5 select-text" aria-labelledby="manage-reviews-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="manage-reviews-title" className="text-2xl font-extrabold tracking-tight">{t('Quản lý đánh giá')}</h1>
          <p className="mt-1 text-sm text-slate-600">{t('Theo dõi điểm sao theo từng trạm, xem đánh giá sau khi khách lấy đồ và xử lý báo cáo từ người dùng.')}</p>
        </div>
        <button type="button" className={control} onClick={refresh} disabled={loading || busy !== null}><RefreshCw className="h-4 w-4" aria-hidden="true" />{t('Tải lại')}</button>
      </header>

      <StationRatingSummary
        embedded
        externalRefreshSignal={retry}
        selectedStationName={stationFilter === 'ALL' ? undefined : stationFilter}
        onStationsLoaded={setSummaryStations}
        onSelectStation={name => {
          setStationFilter(name ?? 'ALL');
          setPage(1);
        }}
      />

      {/* Unified Filter & Search Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
        {/* Row 1: Status Tabs + Result Count & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('Lọc đánh giá')}>
            {filters.map(item => (
              <button
                type="button"
                key={item.id}
                aria-pressed={item.id === filter}
                disabled={busy !== null}
                onClick={() => changeList(item.id, 1)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-50 ${
                  item.id === filter
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-slate-50/70 text-slate-600 border-slate-200/80 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t(item.label)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            {result && (
              <span className="font-semibold text-slate-500 tabular-nums">
                {t('Hiển thị {shown} / {total} đánh giá', {
                  shown: displayedReviews.length,
                  total: totalCountDisplay,
                })}
              </span>
            )}
            {hasAnyFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('Xóa bộ lọc')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Search + Star + Station + Locker Size + Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder={t('Tìm trạm, mã đơn, nội dung...')}
              className="h-9 pl-9 pr-8 w-full rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPage(1);
                }}
                aria-label={t('Xóa tìm kiếm')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            aria-label={t('Lọc theo số sao')}
            value={starFilter}
            onChange={e => {
              setStarFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 lg:col-span-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          >
            <option value="ALL">{t('Tất cả số sao')}</option>
            <option value="5">{t('{n} sao', { n: 5 })}</option>
            <option value="4">{t('{n} sao', { n: 4 })}</option>
            <option value="3">{t('{n} sao', { n: 3 })}</option>
            <option value="2">{t('{n} sao', { n: 2 })}</option>
            <option value="1">{t('1 sao')}</option>
          </select>

          <select
            aria-label={t('Lọc theo trạm')}
            value={stationFilter}
            onChange={e => {
              setStationFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 lg:col-span-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          >
            <option value="ALL">{t('Tất cả trạm')}</option>
            {stationOptions.map(name => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>

          <select
            aria-label={t('Lọc theo cỡ tủ')}
            value={sizeFilter}
            onChange={e => {
              setSizeFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 lg:col-span-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          >
            <option value="ALL">{t('Tất cả cỡ tủ')}</option>
            <option value="S">{t('Tủ cỡ {size}', { size: 'S' })}</option>
            <option value="M">{t('Tủ cỡ {size}', { size: 'M' })}</option>
            <option value="L">{t('Tủ cỡ {size}', { size: 'L' })}</option>
          </select>

          <div className="relative lg:col-span-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label={t('Sắp xếp đánh giá')}
              value={sortBy}
              onChange={e => {
                setSortBy(e.target.value as ReviewSort);
                setPage(1);
              }}
              className="h-9 pl-8 pr-2.5 w-full rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            >
              <option value="newest">{t('Mới nhất')}</option>
              <option value="oldest">{t('Cũ nhất')}</option>
              <option value="stars-asc">{t('Sao thấp nhất')}</option>
              <option value="stars-desc">{t('Sao cao nhất')}</option>
              <option value="reports-desc">{t('Nhiều báo cáo nhất')}</option>
            </select>
          </div>
        </div>

        {/* Row 3: Date Range Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
            <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('Ngày đánh giá')}:</span>
          </span>
          <input
            type="date"
            aria-label={t('Từ ngày')}
            value={dateFrom}
            onChange={e => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
          <span className="text-slate-400">–</span>
          <input
            type="date"
            aria-label={t('Đến ngày')}
            value={dateTo}
            min={dateFrom || undefined}
            onChange={e => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
              aria-label={t('Xóa bộ lọc')}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <p role="status" className={notice ? 'rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800' : 'sr-only'}>{notice || (loading ? t('Đang tải đánh giá…') : '')}</p>
      {loading && !result && <p className="text-sm text-slate-600">{t('Đang tải đánh giá…')}</p>}
      {result && displayedReviews.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">{t('Không có đánh giá phù hợp.')}</p>}
      {result && displayedReviews.length > 0 && (
        <>
          <ul className="grid gap-3" aria-busy={loading}>
            {displayedReviews.map(review => (
              <li key={review.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-bold [overflow-wrap:anywhere]">{review.stationName}</h2>
                    <p className="mt-1 text-xs text-slate-600">{review.bookingCode} · {t('Tủ cỡ {size}', { size: review.lockerSize })} · <time dateTime={review.createdAt}>{displayDate(review.createdAt, lang)}</time></p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${review.isHidden ? 'bg-slate-100 text-slate-700' : 'bg-emerald-100 text-emerald-800'}`}>
                    {review.isHidden ? t('Đã ẩn') : t('Đang hiển thị')}
                  </span>
                </div>
                <div className="my-3 space-y-2">
                  <ReviewStars value={review.stars} size="h-4 w-4" />
                  {review.comment && <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-slate-800">{review.comment}</p>}
                  <ReviewCriteria criteria={review.criteria} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {review.reports > 0 && <button type="button" className={control} aria-expanded={expanded === review.id}
                    onClick={() => setExpanded(current => current === review.id ? null : review.id)}>
                    <Flag className="h-4 w-4" aria-hidden="true" />{t('{reports} báo cáo · {pending} chờ xử lý', { reports: review.reports, pending: review.pendingReports })}
                  </button>}
                  <button type="button" className={control} disabled={loading || busy !== null} onClick={() => void changeVisibility(review)}>
                    {review.isHidden ? <Eye className="h-4 w-4" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
                    {busy === review.id ? t('Đang lưu…') : review.isHidden ? t('Hiển thị lại') : t('Ẩn đánh giá')}
                  </button>
                </div>
                {expanded === review.id && <ReviewReports id={review.id} onResolved={() => {
                  setNotice(t('Đã xử lý báo cáo.'));
                  refresh();
                }} />}
              </li>
            ))}
          </ul>
          <Pagination label={t('Phân trang quản lý đánh giá')} page={safePage} total={totalPages} onChange={next => {
            if (!loading && busy === null) {
              if (hasClientFilters) {
                setPage(next);
              } else {
                changeList(filter, next);
              }
            }
          }} />
        </>
      )}
    </section>
  );
}
