/**
 * AD-FE-02: UC-A02 — Operations Dashboard
 * Biểu đồ doanh thu Clean UI hỗ trợ chuyển đổi Đường cong mượt (Area) & Cột (Bar),
 * thanh tóm tắt 4 chỉ số, trục Y chia mốc thông minh và tooltip chống tràn mép.
 */
import { useMemo, useState, useId } from 'react';
import { TrendingUp, AlertCircle, RefreshCw, Calendar, BarChart3, Activity } from 'lucide-react';
import type { RevenueChartItemDto } from '../../api/adminDashboardService';
import { useLanguage, useT } from '../../i18n';

interface RevenueChartProps {
    data: RevenueChartItemDto[];
    isLoading: boolean;
    isError: boolean;
    selectedDays: number;
    onDaysChange: (days: number) => void;
    onRetry?: () => void;
}

const formatVND = (val: number): string =>
    new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(val);

const formatCompactVND = (val: number): string => {
    if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}B`;
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(val >= 10_000_000 ? 0 : 1)}M`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(0)}k`;
    return val.toFixed(0);
};

const formatDateShort = (dateStr: string): string => {
    const parts = (dateStr || '').split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
};

/** Tính mốc tối đa đẹp mắt cho trục Y (chia hết cho 4 bước gọn) */
function computeNiceMax(rawMax: number): number {
    if (rawMax <= 0) return 100_000;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    const normalized = rawMax / magnitude;
    const step = normalized <= 1.2 ? 1.2 : normalized <= 2 ? 2 : normalized <= 4 ? 4 : normalized <= 5 ? 5 : normalized <= 8 ? 8 : 10;
    return step * magnitude;
}

/** Tạo đường cong mượt Catmull-Rom → Cubic Bézier (không vọt quá đáy trục Y) */
function buildSmoothPath(pts: { x: number; y: number }[], baselineY: number): string {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;

    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];

        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = Math.min(baselineY, p1.y + (p2.y - p0.y) / 6);
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = Math.min(baselineY, p2.y - (p3.y - p1.y) / 6);

        d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
}

export default function RevenueChart({
    data,
    isLoading,
    isError,
    selectedDays,
    onDaysChange,
    onRetry,
}: RevenueChartProps) {
    const t = useT();
    const { lang } = useLanguage();
    const numLocale = lang === 'EN' ? 'en-US' : 'vi-VN';
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const [chartType, setChartType] = useState<'AREA' | 'BAR'>('AREA');
    const gradientId = useId();
    const barGradientId = useId();

    const summary = useMemo(() => {
        const totalRevenue = data.reduce((sum, item) => sum + (item.revenue || 0), 0);
        const totalBookings = data.reduce((sum, item) => sum + (item.bookingCount || 0), 0);
        const avgRevenue = data.length > 0 ? totalRevenue / data.length : 0;
        let peakItem: RevenueChartItemDto | null = null;
        for (const item of data) {
            if (!peakItem || (item.revenue || 0) > (peakItem.revenue || 0)) {
                peakItem = item;
            }
        }
        return { totalRevenue, totalBookings, avgRevenue, peakItem };
    }, [data]);

    const rawMax = Math.max(...data.map((d) => d.revenue || 0), 0);
    const niceMax = computeNiceMax(rawMax);

    const svgWidth = 760;
    const svgHeight = 250;
    const paddingLeft = 56;
    const paddingRight = 22;
    const paddingTop = 22;
    const paddingBottom = 34;

    const chartWidth = svgWidth - paddingLeft - paddingRight;
    const chartHeight = svgHeight - paddingTop - paddingBottom;
    const baselineY = paddingTop + chartHeight;

    const points = useMemo(
        () =>
            data.map((item, index) => {
                const x =
                    data.length === 1
                        ? paddingLeft + chartWidth / 2
                        : paddingLeft + (index / Math.max(data.length - 1, 1)) * chartWidth;
                const normalizedY = niceMax > 0 ? (item.revenue || 0) / niceMax : 0;
                const y = baselineY - normalizedY * chartHeight;
                return { x, y, item, index };
            }),
        [data, niceMax, chartWidth, chartHeight, baselineY],
    );

    const linePath = useMemo(() => buildSmoothPath(points, baselineY), [points, baselineY]);
    const areaPath =
        points.length > 1
            ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${points[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
            : '';

    const hoveredPoint = hoveredIndex !== null && points[hoveredIndex] ? points[hoveredIndex] : null;
    const barSlotWidth = data.length > 0 ? chartWidth / data.length : 24;
    const barWidth = Math.max(8, Math.min(28, barSlotWidth * 0.62));

    // Tooltip positioning: tự động canh trái/giữa/phải để không bị cắt mép
    const tooltipAlignClass = hoveredPoint
        ? hoveredPoint.x / svgWidth < 0.22
            ? 'translate-x-0'
            : hoveredPoint.x / svgWidth > 0.78
            ? '-translate-x-full'
            : '-translate-x-1/2'
        : '-translate-x-1/2';

    return (
        <div className="bg-surface-container-lowest border border-outline-soft rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full select-none">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center shrink-0">
                        <TrendingUp className="w-4 h-4" />
                    </span>
                    <div>
                        <h2 className="text-sm font-bold text-on-surface tracking-tight">{t('Biểu đồ doanh thu')}</h2>
                        <p className="text-xs text-on-surface-muted">
                            {t('Diễn biến doanh thu và lượt đặt trong {days} ngày gần nhất', { days: selectedDays })}
                        </p>
                    </div>
                </div>

                {/* Controls: Chart Type + Time Range */}
                <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center bg-surface-container-low p-0.5 rounded-xl border border-outline-soft text-xs shrink-0">
                        <button
                            type="button"
                            onClick={() => setChartType('AREA')}
                            title={t('Biểu đồ đường')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap transition cursor-pointer ${
                                chartType === 'AREA'
                                    ? 'bg-surface-container-lowest dark:bg-slate-700/90 text-primary dark:text-white shadow-2xs'
                                    : 'text-on-surface-muted hover:text-on-surface'
                            }`}
                        >
                            <Activity className="w-3.5 h-3.5" />
                            <span>{t('Đường')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setChartType('BAR')}
                            title={t('Biểu đồ cột')}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap transition cursor-pointer ${
                                chartType === 'BAR'
                                    ? 'bg-surface-container-lowest dark:bg-slate-700/90 text-primary dark:text-white shadow-2xs'
                                    : 'text-on-surface-muted hover:text-on-surface'
                            }`}
                        >
                            <BarChart3 className="w-3.5 h-3.5" />
                            <span>{t('Cột')}</span>
                        </button>
                    </div>

                    <div className="flex items-center bg-surface-container-low p-0.5 rounded-xl border border-outline-soft text-xs shrink-0">
                        {[
                            { label: '7N', full: '7 ngày', value: 7 },
                            { label: '14N', full: '14 ngày', value: 14 },
                            { label: '30N', full: '30 ngày', value: 30 },
                        ].map((btn) => (
                            <button
                                key={btn.value}
                                type="button"
                                disabled={isLoading}
                                title={t(btn.full)}
                                onClick={() => onDaysChange(btn.value)}
                                className={`px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap transition cursor-pointer ${
                                    selectedDays === btn.value
                                        ? 'bg-surface-container-lowest dark:bg-slate-700/90 text-primary dark:text-white shadow-2xs'
                                        : 'text-on-surface-muted hover:text-on-surface'
                                }`}
                            >
                                {t(btn.full)}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Compact 4-Metric Summary Strip */}
            {!isLoading && !isError && data.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                    <div className="min-w-0 px-3 py-2 rounded-xl bg-surface-container-low/80 border border-outline-soft">
                        <span className="text-[11px] font-semibold text-on-surface-muted block truncate">{t('Tổng doanh thu')}</span>
                        <span className="text-xs sm:text-sm font-extrabold text-primary tabular-nums whitespace-nowrap">
                            {formatVND(summary.totalRevenue)}
                        </span>
                    </div>
                    <div className="min-w-0 px-3 py-2 rounded-xl bg-surface-container-low/80 border border-outline-soft">
                        <span className="text-[11px] font-semibold text-on-surface-muted block truncate">{t('Trung bình / ngày')}</span>
                        <span className="text-xs sm:text-sm font-extrabold text-on-surface tabular-nums whitespace-nowrap">
                            {formatVND(summary.avgRevenue)}
                        </span>
                    </div>
                    <div className="min-w-0 px-3 py-2 rounded-xl bg-surface-container-low/80 border border-outline-soft">
                        <span className="text-[11px] font-semibold text-on-surface-muted block truncate">{t('Ngày cao nhất')}</span>
                        <span className="text-xs sm:text-sm font-extrabold text-emerald-600 tabular-nums whitespace-nowrap">
                            {summary.peakItem ? formatVND(summary.peakItem.revenue) : '0 ₫'}
                        </span>
                    </div>
                    <div className="min-w-0 px-3 py-2 rounded-xl bg-surface-container-low/80 border border-outline-soft">
                        <span className="text-[11px] font-semibold text-on-surface-muted block truncate">{t('Tổng lượt đặt')}</span>
                        <span className="text-xs sm:text-sm font-extrabold text-on-surface tabular-nums whitespace-nowrap">
                            {summary.totalBookings.toLocaleString(numLocale)} {t('lượt')}
                        </span>
                    </div>
                </div>
            )}

            {/* Chart Viewport */}
            <div className="relative min-h-[245px] flex items-center justify-center flex-1">
                {isLoading ? (
                    <div className="w-full flex flex-col items-center justify-center py-12 space-y-2">
                        <div className="w-7 h-7 rounded-full border-2 border-blue-500/20 border-t-blue-500 animate-spin" />
                        <p className="text-xs text-slate-500">{t('Đang tải biểu đồ doanh thu...')}</p>
                    </div>
                ) : isError ? (
                    <div className="w-full py-10 flex flex-col items-center justify-center text-center p-4">
                        <AlertCircle className="w-7 h-7 text-rose-500 mb-2" />
                        <p className="text-xs font-semibold text-rose-600">{t('Không thể tải dữ liệu biểu đồ doanh thu')}</p>
                        {onRetry && (
                            <button
                                type="button"
                                onClick={onRetry}
                                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 transition cursor-pointer"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>{t('Thử lại')}</span>
                            </button>
                        )}
                    </div>
                ) : data.length === 0 ? (
                    <div className="w-full py-12 flex flex-col items-center justify-center text-center">
                        <Calendar className="w-7 h-7 text-slate-300 mb-2" />
                        <p className="text-xs font-semibold text-slate-600">{t('Chưa có dữ liệu doanh thu')}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{t('Không ghi nhận giao dịch trong giai đoạn này.')}</p>
                    </div>
                ) : (
                    <div className="w-full min-w-0">
                        <div className="relative w-full">
                            <svg
                                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                                className="w-full h-auto overflow-visible"
                            >
                                <defs>
                                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="var(--chart-primary)" stopOpacity="0.24" />
                                        <stop offset="75%" stopColor="var(--chart-primary)" stopOpacity="0.05" />
                                        <stop offset="100%" stopColor="var(--chart-primary)" stopOpacity="0.0" />
                                    </linearGradient>
                                    <linearGradient id={barGradientId} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="var(--chart-primary)" stopOpacity="0.95" />
                                        <stop offset="100%" stopColor="var(--chart-primary-soft)" stopOpacity="0.72" />
                                    </linearGradient>
                                </defs>

                                {/* Y-axis grid lines & nice ticks */}
                                {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
                                    const y = baselineY - pct * chartHeight;
                                    const val = niceMax * pct;
                                    return (
                                        <g key={pct}>
                                            <line
                                                x1={paddingLeft}
                                                y1={y}
                                                x2={svgWidth - paddingRight}
                                                y2={y}
                                                stroke="var(--chart-grid)"
                                                strokeWidth={pct === 0 ? 1.2 : 1}
                                                strokeDasharray={pct === 0 ? undefined : '4 4'}
                                            />
                                            <text
                                                x={paddingLeft - 10}
                                                y={y + 3.5}
                                                fill="var(--chart-axis)"
                                                fontSize="10.5"
                                                textAnchor="end"
                                                fontFamily="ui-monospace, SFMono-Regular, monospace"
                                            >
                                                {formatCompactVND(val)}
                                            </text>
                                        </g>
                                    );
                                })}

                                {/* Area / Smooth Line Mode */}
                                {chartType === 'AREA' && (
                                    <>
                                        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
                                        {linePath && (
                                            <path
                                                d={linePath}
                                                fill="none"
                                                stroke="var(--chart-primary)"
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        )}
                                    </>
                                )}

                                {/* Interactive Points / Bars + X Labels */}
                                {(() => {
                                    const step = Math.max(1, Math.ceil(points.length / 7));
                                    const minGapToLast = Math.max(2, Math.floor(step * 0.6));
                                    return points.map((pt, i) => {
                                        const isHovered = hoveredIndex === i;
                                        const isLast = i === points.length - 1;
                                        const showLabel =
                                            points.length <= 8 ||
                                            isLast ||
                                            (i % step === 0 && points.length - 1 - i >= minGapToLast);
                                        const barH = Math.max(pt.item.revenue > 0 ? 4 : 2, baselineY - pt.y);
                                        const slotX = paddingLeft + i * barSlotWidth;
                                        const cx = chartType === 'BAR' ? slotX + barSlotWidth / 2 : pt.x;

                                    return (
                                        <g key={pt.item.date || i}>
                                            {showLabel && (
                                                <text
                                                    x={cx}
                                                    y={svgHeight - 10}
                                                    fill={isHovered ? 'var(--chart-primary)' : 'var(--chart-axis)'}
                                                    fontSize="10.5"
                                                    fontWeight={isHovered ? 700 : 500}
                                                    textAnchor="middle"
                                                >
                                                    {formatDateShort(pt.item.date)}
                                                </text>
                                            )}

                                            {chartType === 'BAR' ? (
                                                <rect
                                                    x={cx - barWidth / 2}
                                                    y={baselineY - barH}
                                                    width={barWidth}
                                                    height={barH}
                                                    rx={Math.min(6, barWidth / 2)}
                                                    fill={
                                                        pt.item.revenue > 0
                                                            ? isHovered
                                                                ? 'var(--chart-primary-hover)'
                                                                : `url(#${barGradientId})`
                                                            : 'var(--chart-grid)'
                                                    }
                                                    className="transition-all duration-200"
                                                />
                                            ) : (
                                                <>
                                                    {isHovered && (
                                                        <line
                                                            x1={pt.x}
                                                            y1={paddingTop}
                                                            x2={pt.x}
                                                            y2={baselineY}
                                                            stroke="var(--chart-primary)"
                                                            strokeOpacity="0.45"
                                                            strokeWidth="1.5"
                                                            strokeDasharray="3 3"
                                                        />
                                                    )}
                                                    {(isHovered || pt.item.revenue > 0) && (
                                                        <circle
                                                            cx={pt.x}
                                                            cy={pt.y}
                                                            r={isHovered ? 6 : 3.2}
                                                            fill={isHovered ? 'var(--chart-primary-hover)' : 'var(--chart-primary)'}
                                                            stroke="var(--color-surface-container-lowest)"
                                                            strokeWidth={isHovered ? 2.5 : 1.8}
                                                            className="transition-all duration-150"
                                                        />
                                                    )}
                                                </>
                                            )}

                                            <rect
                                                x={chartType === 'BAR' ? slotX : pt.x - barSlotWidth / 2}
                                                y={paddingTop}
                                                width={Math.max(barSlotWidth, 16)}
                                                height={chartHeight}
                                                fill="transparent"
                                                className="cursor-pointer"
                                                onMouseEnter={() => setHoveredIndex(i)}
                                                onMouseLeave={() => setHoveredIndex(null)}
                                            />
                                        </g>
                                        );
                                    });
                                })()}
                            </svg>

                            {/* High-contrast, Edge-safe Tooltip */}
                            {hoveredPoint && (
                                <div
                                    className={`absolute pointer-events-none z-30 transform ${tooltipAlignClass}`}
                                    style={{
                                        left: `${
                                            ((chartType === 'BAR'
                                                ? paddingLeft + hoveredPoint.index * barSlotWidth + barSlotWidth / 2
                                                : hoveredPoint.x) /
                                                svgWidth) *
                                            100
                                        }%`,
                                        top: `${Math.max(4, (hoveredPoint.y / svgHeight) * 100 - 4)}%`,
                                        transform: `translate(${
                                            hoveredPoint.x / svgWidth < 0.22
                                                ? '0%'
                                                : hoveredPoint.x / svgWidth > 0.78
                                                ? '-100%'
                                                : '-50%'
                                        }, ${hoveredPoint.y < 85 ? '14px' : '-108%'})`,
                                    }}
                                >
                                    <div className="bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md text-white border border-slate-700/80 ring-1 ring-white/10 rounded-xl px-3.5 py-2.5 shadow-xl whitespace-nowrap text-xs space-y-1">
                                        <div className="flex items-center justify-between gap-4 border-b border-slate-700/80 pb-1">
                                            <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
                                                <Calendar className="w-3 h-3 text-blue-400" />
                                                {formatDateShort(hoveredPoint.item.date)}
                                            </span>
                                            <span className="text-[11px] font-mono text-slate-400">
                                                {hoveredPoint.item.date}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-4">
                                            <span className="text-slate-300">{t('Doanh thu')}</span>
                                            <span className="font-extrabold text-emerald-400 tabular-nums">
                                                {formatVND(hoveredPoint.item.revenue)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-4">
                                            <span className="text-slate-300">{t('Lượt đặt')}</span>
                                            <span className="font-bold text-white tabular-nums">
                                                {hoveredPoint.item.bookingCount} {t('đơn')}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
