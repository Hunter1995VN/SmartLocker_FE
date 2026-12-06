import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Star, RefreshCw, AlertCircle } from 'lucide-react';
import apiClient from '../../../api/client';
import Pagination, { usePagination } from '../Pagination';
import { useT } from '../../../i18n';

interface Rating {
  stationId: string;
  stationName?: string;
  count: number;
  average: number;
}

interface StationRatingSummaryProps {
  embedded?: boolean;
  externalRefreshSignal?: number;
  selectedStationName?: string;
  onSelectStation?: (stationName: string | null) => void;
  onStationsLoaded?: (stationNames: string[]) => void;
  onSummaryLoaded?: (summary: { average: number; total: number; stationCount: number }) => void;
  onRefreshingChange?: (refreshing: boolean) => void;
}

const tone = (avg: number) =>
  avg >= 4
    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
    : avg >= 3
    ? 'text-amber-700 bg-amber-50 border-amber-200'
    : 'text-rose-700 bg-rose-50 border-rose-200';

/** Admin/Staff: average stars per station from reviews travellers send after pickup. */
export default function StationRatingSummary({
  embedded = false,
  externalRefreshSignal = 0,
  selectedStationName,
  onSelectStation,
  onStationsLoaded,
  onSummaryLoaded,
  onRefreshingChange,
}: StationRatingSummaryProps) {
  const t = useT();
  const [ratings, setRatings] = useState<Rating[] | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const onSummaryLoadedRef = useRef(onSummaryLoaded);
  const onStationsLoadedRef = useRef(onStationsLoaded);
  const onRefreshingChangeRef = useRef(onRefreshingChange);
  const prevRefreshSignalRef = useRef(externalRefreshSignal);

  useEffect(() => {
    onSummaryLoadedRef.current = onSummaryLoaded;
  }, [onSummaryLoaded]);

  useEffect(() => {
    onStationsLoadedRef.current = onStationsLoaded;
  }, [onStationsLoaded]);

  useEffect(() => {
    onRefreshingChangeRef.current = onRefreshingChange;
  }, [onRefreshingChange]);

  useEffect(() => {
    onRefreshingChangeRef.current?.(loading);
  }, [loading]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = (await apiClient.get<Rating[]>('/api/admin/traveler-support/ratings')).data;
      setRatings(data);
      setMessage('');
    } catch {
      setMessage(t('Không tải được điểm đánh giá trạm.'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (externalRefreshSignal > prevRefreshSignalRef.current) {
      prevRefreshSignalRef.current = externalRefreshSignal;
      void load();
    }
  }, [externalRefreshSignal, load]);

  const sorted = useMemo(
    () => [...(ratings ?? [])].sort((a, b) => a.average - b.average || b.count - a.count),
    [ratings]
  );
  const pgRatings = usePagination(sorted, 10);
  const total = useMemo(() => sorted.reduce((sum, r) => sum + r.count, 0), [sorted]);
  const overall = useMemo(
    () => (total ? sorted.reduce((sum, r) => sum + r.average * r.count, 0) / total : 0),
    [sorted, total]
  );

  useEffect(() => {
    if (ratings !== null) {
      onSummaryLoadedRef.current?.({
        average: overall,
        total,
        stationCount: sorted.length,
      });
      onStationsLoadedRef.current?.(
        sorted.map((r) => r.stationName).filter((n): n is string => Boolean(n))
      );
    }
  }, [ratings, overall, total, sorted]);

  return (
    <section
      className="bg-surface-container-lowest rounded-2xl border border-outline-soft shadow-xs p-4 sm:p-5 space-y-4"
      aria-label={t('Đánh giá chất lượng trạm')}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/70 flex items-center justify-center shrink-0">
            <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-on-surface tracking-tight">
              {t('Đánh giá chất lượng trạm')}
            </h2>
            <p className="text-xs text-on-surface-muted">
              {t('Điểm sao khách chấm sau khi lấy đồ. Trạm điểm thấp xếp trước để ưu tiên kiểm tra.')}
              {onSelectStation ? ` ${t('Bấm vào trạm để lọc đánh giá bên dưới')}.` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!!sorted.length && (
            <div className="inline-flex items-baseline gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-low border border-outline-soft">
              <span className="text-lg font-extrabold text-on-surface tracking-tight tabular-nums">
                {overall.toFixed(1)}
              </span>
              <span className="text-xs font-semibold text-on-surface-muted tabular-nums">
                {t('/ 5 · {total} lượt · {stations} trạm', { total, stations: sorted.length })}
              </span>
            </div>
          )}

          {!embedded && (
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-xs text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low transition disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin motion-reduce:animate-none' : ''}`} />
              {t('Tải lại')}
            </button>
          )}
        </div>
      </div>

      {message && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          {message}
        </p>
      )}
      {!ratings && !message && (
        <div role="status" className="h-20 rounded-xl bg-surface-container-low animate-pulse motion-reduce:animate-none" />
      )}
      {ratings?.length === 0 && (
        <p className="py-8 text-center text-xs text-on-surface-muted">{t('Chưa có đánh giá nào được gửi.')}</p>
      )}

      {!!sorted.length && (
        <>
          <ul className="divide-y divide-outline-soft">
            {pgRatings.pageItems.map((item) => {
              const displayName = item.stationName || item.stationId;
              const isSelected = Boolean(onSelectStation && selectedStationName && selectedStationName === item.stationName);
              const rowContent = (
                <>
                  <span className="flex-1 min-w-0 text-xs font-semibold text-on-surface truncate text-left">
                    {displayName}
                  </span>
                  <span
                    className="hidden sm:block w-32 h-2 rounded-full bg-surface-container-low dark:bg-slate-800 overflow-hidden"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-full bg-amber-400"
                      style={{ width: `${Math.min(100, Math.max(0, (item.average / 5) * 100))}%` }}
                    />
                  </span>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-bold tabular-nums ${tone(
                      item.average
                    )}`}
                  >
                    <Star className="w-3 h-3 fill-current" />
                    {item.average.toFixed(1)}
                  </span>
                  <span className="shrink-0 w-16 text-right text-xs text-on-surface-muted tabular-nums">
                    {t('{count} lượt', { count: item.count })}
                  </span>
                </>
              );

              return (
                <li key={item.stationId} className="py-1.5">
                  {onSelectStation && item.stationName ? (
                    <button
                      type="button"
                      onClick={() => onSelectStation(isSelected ? null : item.stationName!)}
                      aria-pressed={isSelected}
                      className={`w-full px-2.5 py-2 rounded-xl flex items-center gap-3 transition cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/80 ring-1 ring-blue-200'
                          : 'hover:bg-surface-container-low/70'
                      }`}
                    >
                      {rowContent}
                    </button>
                  ) : (
                    <div className="px-1 py-1.5 flex items-center gap-3">{rowContent}</div>
                  )}
                </li>
              );
            })}
          </ul>
          <Pagination
            page={pgRatings.page}
            totalPages={pgRatings.totalPages}
            total={sorted.length}
            from={pgRatings.from}
            to={pgRatings.to}
            onPageChange={pgRatings.setPage}
            label="trạm"
          />
        </>
      )}
    </section>
  );
}
