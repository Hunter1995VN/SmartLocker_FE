import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Flag, MapPin, Pause, Play, Star } from 'lucide-react';
import { tokenStore } from '../../api/client';
import { stationReviewService, type PublicReview } from '../../api/stationReviewService';
import ReviewCriteria from '../booking/ReviewCriteria';
import ReviewStars from '../booking/ReviewStars';
import ReviewReportDialog from './ReviewReportDialog';
import './CustomerReviews.css';
import { useLanguage, useT } from '../../i18n';

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

function subscribeToMotionPreference(onChange: () => void) {
  const preference = window.matchMedia(reducedMotionQuery);
  preference.addEventListener('change', onChange);
  return () => preference.removeEventListener('change', onChange);
}

const prefersReducedMotion = () => window.matchMedia(reducedMotionQuery).matches;

export default function CustomerReviews({ initialPage = 1, onLogin }: { initialPage?: number; onLogin: (page: number) => void }) {
  const t = useT();
  const { lang } = useLanguage();
  const [items, setItems] = useState<PublicReview[]>([]);
  const [average, setAverage] = useState(0);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [reportId, setReportId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focusInCards, setFocusInCards] = useState(false);
  const [starFilter, setStarFilter] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest'>('newest');
  const reducedMotion = useSyncExternalStore(subscribeToMotionPreference, prefersReducedMotion);

  const locale = lang === 'EN' ? 'en-US' : 'vi-VN';
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const ratingFormat = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), [locale]);
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh' }), [locale]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);

    stationReviewService.publicReviews(1, controller.signal).then(async (firstPage) => {
      if (controller.signal.aborted) return;
      setAverage(firstPage.average);
      setCount(firstPage.count);

      const totalPages = Math.min(10, Math.ceil(firstPage.count / Math.max(1, firstPage.pageSize)));
      if (totalPages <= 1) {
        setItems(firstPage.items);
        setLoading(false);
        return;
      }

      const restPages = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, i) =>
          stationReviewService.publicReviews(i + 2, controller.signal).catch(() => null),
        ),
      );
      if (controller.signal.aborted) return;

      const merged = [
        ...firstPage.items,
        ...restPages.flatMap((p) => (p ? p.items : [])),
      ];
      setItems(merged);
      setLoading(false);
    }).catch(() => {
      if (controller.signal.aborted) return;
      setError(true);
      setLoading(false);
    });

    return () => controller.abort();
  }, [retry]);

  function startReport(id: string) {
    if (!tokenStore.get()) {
      onLogin(initialPage);
      return;
    }
    setAnnouncement('');
    setReportId(id);
  }

  const filteredItems = useMemo(() => {
    const baseList = starFilter === 'all' ? items : items.filter((r) => r.stars === starFilter);
    return [...baseList].sort((a, b) => {
      if (sortBy === 'highest') {
        if (b.stars !== a.stars) return b.stars - a.stars;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return sortBy === 'oldest' ? -diff : diff;
    });
  }, [items, starFilter, sortBy]);

  const shouldMarquee = !reducedMotion && filteredItems.length > 1;
  const isTrackPaused = paused || hovering || focusInCards || Boolean(reportId);
  const marqueeDurationSec = Math.max(24, filteredItems.length * 6);

  const renderCard = (review: PublicReview, keySuffix: string, isDuplicate = false) => (
    <li
      key={`${review.id}-${keySuffix}`}
      aria-hidden={isDuplicate || undefined}
      className={`flex min-w-0 flex-col gap-3.5 rounded-2xl border border-outline-variant/60 bg-white p-5 shadow-elevation-1 transition-shadow hover:shadow-elevation-2 sm:p-6 ${
        shouldMarquee ? 'w-[310px] sm:w-[360px] shrink-0' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReviewStars value={review.stars} size="h-4 w-4" />
        <time dateTime={review.createdAt} className="text-xs text-on-surface-variant">
          {dateFormat.format(new Date(review.createdAt))}
        </time>
      </div>
      {review.comment && (
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed text-on-surface line-clamp-3">
          {review.comment}
        </p>
      )}
      <ReviewCriteria criteria={review.criteria} />
      <div className="mt-auto flex items-end justify-between gap-3 border-t border-outline-variant/40 pt-4">
        <div className="min-w-0">
          <p className="flex items-start gap-1.5 text-sm font-semibold text-on-surface">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="[overflow-wrap:anywhere]">{review.stationName}</span>
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">
            {t('Đã sử dụng tủ cỡ')} {review.lockerSize}
          </p>
        </div>
        {!isDuplicate && !review.isOwn && (review.hasReported ? (
          <span className="shrink-0 text-xs text-on-surface-variant">{t('Đã báo cáo')}</span>
        ) : (
          <button
            type="button"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low hover:text-primary cursor-pointer"
            onClick={() => startReport(review.id)}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" /> {t('Báo cáo')}
          </button>
        ))}
      </div>
    </li>
  );

  return (
    <section id="customer-reviews" aria-labelledby="customer-reviews-title" className="scroll-mt-24 bg-surface-container-low py-16 sm:py-22 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="customer-reviews-title" className="text-3xl font-bold tracking-tight text-on-surface md:text-4xl">
              {t('Đánh giá từ khách hàng')}
            </h2>
            <p className="mt-2 text-on-surface-variant">
              {t('Trải nghiệm thực tế sau khi sử dụng tủ SmartLocker.')}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {count > 0 && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-outline-variant/60 bg-white px-4 py-2 shadow-elevation-1">
                <Star className="h-5 w-5 fill-amber-400 text-amber-500" aria-hidden="true" />
                <span className="font-bold">{ratingFormat.format(average)}/5</span>
                <span className="text-sm text-on-surface-variant">· {numberFormat.format(count)} {t('lượt đánh giá')}</span>
              </div>
            )}
            {shouldMarquee && (
              <button
                type="button"
                aria-label={paused ? t('Tiếp tục tự chuyển đánh giá') : t('Tạm dừng tự chuyển đánh giá')}
                title={paused ? t('Tiếp tục tự chuyển đánh giá') : t('Tạm dừng tự chuyển đánh giá')}
                onClick={() => setPaused((v) => !v)}
                className="inline-flex items-center justify-center rounded-2xl border border-outline-variant/60 bg-white p-2.5 text-primary shadow-elevation-1 hover:bg-primary-fixed focus-visible:outline-2 focus-visible:outline-primary cursor-pointer transition-colors"
              >
                {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
              </button>
            )}
          </div>
        </div>

        <p role="status" className="sr-only">{announcement || (loading ? t('Đang tải đánh giá') : '')}</p>
        {error && (
          <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 text-sm text-error">
            <span>{t('Chưa tải được đánh giá.')}</span>
            <button type="button" className="font-semibold underline cursor-pointer" onClick={() => setRetry((n) => n + 1)}>
              {t('Thử lại')}
            </button>
          </div>
        )}
        {loading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-white/70 motion-safe:animate-pulse" />
            ))}
          </div>
        )}
        {!loading && !error && count === 0 && (
          <p className="rounded-2xl border border-outline-variant/50 bg-white p-6 text-on-surface-variant">
            {t('Chưa có đánh giá công khai.')}
          </p>
        )}

        {!loading && !error && count > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t('Lọc theo số sao')}>
              <button
                type="button"
                onClick={() => setStarFilter('all')}
                aria-pressed={starFilter === 'all'}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  starFilter === 'all'
                    ? 'bg-primary-container text-white shadow-xs'
                    : 'bg-white border border-outline-variant/60 text-on-surface-variant hover:border-primary/40 hover:text-on-surface'
                }`}
              >
                {t('Tất cả')} ({items.length})
              </button>
              {[5, 4, 3, 2, 1].map((star) => {
                const starCount = items.filter((r) => r.stars === star).length;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setStarFilter(star)}
                    aria-pressed={starFilter === star}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      starFilter === star
                        ? 'bg-primary-container text-white shadow-xs'
                        : 'bg-white border border-outline-variant/60 text-on-surface-variant hover:border-primary/40 hover:text-on-surface'
                    }`}
                  >
                    <span>{star}</span>
                    <Star className={`h-3 w-3 ${starFilter === star ? 'fill-amber-300 text-amber-300' : 'fill-amber-400 text-amber-400'}`} aria-hidden="true" />
                    <span className="opacity-75">({starCount})</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="reviews-sort" className="text-xs font-semibold text-on-surface-variant">
                {t('Sắp xếp:')}
              </label>
              <select
                id="reviews-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'highest')}
                className="rounded-xl border border-outline-variant/60 bg-white px-3 py-1.5 text-xs font-semibold text-on-surface outline-none focus:border-primary cursor-pointer"
              >
                <option value="newest">{t('Mới nhất')}</option>
                <option value="highest">{t('Sao cao nhất')}</option>
                <option value="oldest">{t('Cũ nhất')}</option>
              </select>
            </div>
          </div>
        )}

        {!loading && !error && count > 0 && filteredItems.length === 0 && (
          <div className="rounded-2xl border border-outline-variant/50 bg-white p-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-on-surface-variant">
              {t('Chưa có đánh giá {n} sao.', { n: starFilter === 'all' ? 5 : starFilter })}
            </p>
            <button
              type="button"
              onClick={() => setStarFilter('all')}
              className="text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              {t('Xem tất cả đánh giá')}
            </button>
          </div>
        )}
      </div>

      {!loading && !error && filteredItems.length > 0 && (
        shouldMarquee ? (
          <div
            className="relative mx-auto max-w-[1440px] overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
            onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovering(true); }}
            onPointerLeave={() => setHovering(false)}
            onFocus={() => setFocusInCards(true)}
            onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocusInCards(false); }}
          >
            <ul
              className={`review-marquee-track review-marquee-animate ${isTrackPaused ? 'review-marquee-paused' : ''}`}
              style={{ ['--marquee-duration' as string]: `${marqueeDurationSec}s` }}
            >
              {filteredItems.map((review) => renderCard(review, 'a', false))}
              {filteredItems.map((review) => renderCard(review, 'b', true))}
            </ul>
          </div>
        ) : (
          <div className="mx-auto max-w-7xl px-4 md:px-8">
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((review) => renderCard(review, 'static', false))}
            </ul>
          </div>
        )
      )}

      {reportId && (
        <ReviewReportDialog
          reviewId={reportId}
          onClose={() => setReportId(null)}
          onReported={() => {
            setItems((current) => current.map((item) => (item.id === reportId ? { ...item, hasReported: true } : item)));
            setAnnouncement(t('Đã gửi báo cáo đánh giá.'));
            setReportId(null);
          }}
        />
      )}
    </section>
  );
}
