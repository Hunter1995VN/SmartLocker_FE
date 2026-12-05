import { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Flag, RefreshCw, Search, X } from 'lucide-react';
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

export default function ReviewManagementView() {
  const t = useT();
  const { lang } = useLanguage();
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [starFilter, setStarFilter] = useState<string>('ALL');
  const [stationFilter, setStationFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ReviewPage<AdminReview> | null>(null);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const request = new AbortController();
    stationReviewService.adminReviews(filter, page, request.signal).then(data => {
      if (request.signal.aborted) return;
      if (page > 1 && data.items.length === 0) {
        setPage(Math.max(1, Math.ceil(data.count / data.pageSize)));
        return;
      }
      setResult(data);
      setLoading(false);
    }).catch(err => {
      if (request.signal.aborted) return;
      setResult(null);
      setError(getApiErrorMessage(err, t('Không tải được danh sách đánh giá.')));
      setLoading(false);
    });
    return () => request.abort();
  }, [filter, page, retry, t]);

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
    setFilter(nextFilter);
    setPage(nextPage);
  }

  const stationOptions = useMemo(() => {
    const names = new Set((result?.items ?? []).map(r => r.stationName).filter(Boolean));
    return Array.from(names).sort((a, b) => a.localeCompare(b, lang === 'EN' ? 'en' : 'vi'));
  }, [result, lang]);

  const filteredReviews = useMemo(() => {
    const list = result?.items ?? [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter(r => {
      if (starFilter !== 'ALL' && r.stars !== Number(starFilter)) return false;
      if (stationFilter !== 'ALL' && r.stationName !== stationFilter) return false;
      if (q) {
        const hay = `${r.stationName} ${r.bookingCode} ${r.comment ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [result, searchQuery, starFilter, stationFilter]);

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
        onSelectStation={name => setStationFilter(name ?? 'ALL')}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('Lọc đánh giá')}>
          {filters.map(item => (
            <button type="button" key={item.id} aria-pressed={item.id === filter} disabled={busy !== null}
              className={`${control} aria-pressed:border-blue-600 aria-pressed:bg-blue-50 aria-pressed:text-blue-800`}
              onClick={() => changeList(item.id, 1)}>{t(item.label)}</button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={t('Tìm trạm, mã đơn, nội dung...')}
              className="h-9 pl-9 pr-8 w-56 sm:w-64 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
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
            onChange={e => setStarFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            onChange={e => setStationFilter(e.target.value)}
            className="h-9 px-3 max-w-[200px] rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">{t('Tất cả trạm')}</option>
            {stationOptions.map(name => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      <p role="status" className={notice ? 'rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800' : 'sr-only'}>{notice || (loading ? t('Đang tải đánh giá…') : '')}</p>
      {loading && !result && <p className="text-sm text-slate-600">{t('Đang tải đánh giá…')}</p>}
      {result && filteredReviews.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">{t('Không có đánh giá phù hợp.')}</p>}
      {result && filteredReviews.length > 0 && (
        <>
          <ul className="grid gap-3" aria-busy={loading}>
            {filteredReviews.map(review => (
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
          <Pagination label={t('Phân trang quản lý đánh giá')} page={page} total={Math.ceil(result.count / result.pageSize)} onChange={next => {
            if (!loading && busy === null) changeList(filter, next);
          }} />
        </>
      )}
    </section>
  );
}
