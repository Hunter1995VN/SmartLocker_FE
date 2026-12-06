/**
 * AD-FE-02: UC-A02 — Operations Dashboard
 * Biểu đồ Donut + thanh phân bổ ngăn tủ toàn mạng theo phong cách Clean UI.
 * Hỗ trợ di chuột nổi bật từng nhóm: Sẵn sàng, Đang sử dụng, Bảo trì / Tạm khóa trên cả Light & Dark mode.
 */
import { useState } from 'react';
import { Layers, ArrowUpRight } from 'lucide-react';
import { useLanguage, useT } from '../../i18n';

interface LockerCompartmentAllocationProps {
    totalLockers: number;
    availableLockers: number;
    occupiedLockers: number;
    maintenanceLockers: number;
    isLoading: boolean;
    onNavigateOccupancy?: () => void;
}

export default function LockerCompartmentAllocation({
    totalLockers,
    availableLockers,
    occupiedLockers,
    maintenanceLockers,
    isLoading,
    onNavigateOccupancy,
}: LockerCompartmentAllocationProps) {
    const t = useT();
    const { lang } = useLanguage();
    const numLocale = lang === 'EN' ? 'en-US' : 'vi-VN';
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);

    const availablePct = totalLockers > 0 ? (availableLockers / totalLockers) * 100 : 0;
    const occupiedPct = totalLockers > 0 ? (occupiedLockers / totalLockers) * 100 : 0;
    const maintPct = totalLockers > 0 ? (maintenanceLockers / totalLockers) * 100 : 0;

    const segments = [
        {
            key: 'available',
            label: 'Sẵn sàng',
            desc: 'Có thể đặt ngay',
            count: availableLockers,
            pct: availablePct,
            color: 'var(--chart-emerald)',
            dotClass: 'bg-emerald-500',
            barClass: 'bg-emerald-500',
            pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
            activeRing: 'border-emerald-400/60 ring-1 ring-emerald-500/30 bg-emerald-50/40',
        },
        {
            key: 'occupied',
            label: 'Đang dùng',
            desc: 'Đang lưu trữ đồ',
            count: occupiedLockers,
            pct: occupiedPct,
            color: 'var(--chart-blue)',
            dotClass: 'bg-blue-500',
            barClass: 'bg-blue-500',
            pillClass: 'bg-blue-50 text-blue-700 border-blue-200/80',
            activeRing: 'border-blue-400/60 ring-1 ring-blue-500/30 bg-blue-50/40',
        },
        {
            key: 'maint',
            label: 'Bảo trì',
            desc: 'Tạm dừng phục vụ',
            count: maintenanceLockers,
            pct: maintPct,
            color: 'var(--chart-rose)',
            dotClass: 'bg-rose-500',
            barClass: 'bg-rose-500',
            pillClass: 'bg-rose-50 text-rose-700 border-rose-200/80',
            activeRing: 'border-rose-400/60 ring-1 ring-rose-500/30 bg-rose-50/40',
        },
    ];

    // Multi-segment Donut geometry (keeps tiny non-zero slices cleanly visible without hairline artifacts)
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const activeSegs = segments.filter((seg) => seg.count > 0 && seg.pct > 0);
    const arcGap = activeSegs.length > 1 ? 2.5 : 0;
    const usableCircumference = circumference - arcGap * activeSegs.length;
    const rawDashes = activeSegs.map((seg) => Math.max(4.5, (seg.pct / 100) * usableCircumference));
    const rawSum = rawDashes.reduce((s, d) => s + d, 0) || 1;
    const scaleFactor = usableCircumference / rawSum;

    const donutArcs = activeSegs.reduce<
        Array<{ key: string; color: string; dash: number; offset: number }>
    >((acc, seg, idx) => {
        const dash = rawDashes[idx] * scaleFactor;
        const prevTotal = acc.reduce((s, a) => s + a.dash + arcGap, 0);
        acc.push({ key: seg.key, color: seg.color, dash, offset: -prevTotal });
        return acc;
    }, []);

    const activeSeg = hoveredKey ? segments.find((s) => s.key === hoveredKey) : null;

    return (
        <div className="bg-surface-container-lowest border border-outline-soft rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full select-none">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 border border-teal-200/70 flex items-center justify-center shrink-0">
                        <Layers className="w-4 h-4" />
                    </span>
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-sm font-bold text-on-surface tracking-tight">
                                {t('Phân bổ ngăn tủ toàn mạng')}
                            </h2>
                            <span className="px-2 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant font-bold text-xs border border-outline-soft tabular-nums">
                                {totalLockers.toLocaleString(numLocale)} {t('ngăn')}
                            </span>
                        </div>
                        <p className="text-xs text-on-surface-muted mt-0.5">
                            {t('Tỷ lệ sẵn sàng, đang sử dụng và bảo trì theo thời gian thực.')}
                        </p>
                    </div>
                </div>

                {onNavigateOccupancy && (
                    <button
                        type="button"
                        onClick={onNavigateOccupancy}
                        className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200/80 text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer shrink-0 self-start sm:self-auto"
                    >
                        <span>{t('Phân tích chi tiết')}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>

            {isLoading ? (
                <div className="h-36 bg-surface-container-low rounded-xl animate-pulse" />
            ) : totalLockers === 0 ? (
                <div className="p-8 text-center text-xs text-on-surface-muted">{t('Chưa có dữ liệu ô tủ trong hệ thống.')}</div>
            ) : (
                <div className="flex-1 flex flex-col justify-center">
                    {/* Donut + Balanced 3-Column Breakdown */}
                    <div className="flex flex-col sm:flex-row items-center gap-5">
                        {/* Interactive Donut */}
                        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                            <svg className="w-full h-full -rotate-90" viewBox="0 0 110 110">
                                <circle
                                    cx="55"
                                    cy="55"
                                    r={radius}
                                    fill="transparent"
                                    stroke="var(--chart-grid)"
                                    strokeWidth="12"
                                />
                                {donutArcs.map((arc) => {
                                    const isDimmed = hoveredKey !== null && hoveredKey !== arc.key;
                                    const isHighlighted = hoveredKey === arc.key;
                                    return (
                                        <circle
                                            key={arc.key}
                                            cx="55"
                                            cy="55"
                                            r={radius}
                                            fill="transparent"
                                            stroke={arc.color}
                                            strokeWidth={isHighlighted ? 14 : 12}
                                            strokeDasharray={`${Math.max(0, arc.dash)} ${circumference}`}
                                            strokeDashoffset={arc.offset}
                                            strokeLinecap={activeSegs.length > 1 ? 'round' : 'butt'}
                                            opacity={isDimmed ? 0.3 : 1}
                                            className="transition-all duration-300 cursor-pointer"
                                            onMouseEnter={() => setHoveredKey(arc.key)}
                                            onMouseLeave={() => setHoveredKey(null)}
                                        />
                                    );
                                })}
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
                                <span className="text-lg font-extrabold text-on-surface tabular-nums leading-none">
                                    {activeSeg
                                        ? `${activeSeg.pct.toFixed(1)}%`
                                        : `${availablePct.toFixed(1)}%`}
                                </span>
                                <span className="text-[11px] font-semibold text-on-surface-muted mt-1 truncate max-w-[78px]">
                                    {t(activeSeg ? activeSeg.label : 'Sẵn sàng')}
                                </span>
                            </div>
                        </div>

                        {/* Interactive Status Cards with Individual Meter Bars (always 3 uniform columns on sm+) */}
                        <div className="flex-1 w-full min-w-0">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                                {segments.map((seg) => {
                                    const isActive = hoveredKey === seg.key;
                                    const fillWidth = seg.count > 0 ? Math.max(4, seg.pct) : 0;
                                    return (
                                        <div
                                            key={seg.key}
                                            onMouseEnter={() => setHoveredKey(seg.key)}
                                            onMouseLeave={() => setHoveredKey(null)}
                                            className={`min-w-0 p-3 rounded-xl border transition-all cursor-default flex flex-col justify-between gap-2.5 ${
                                                isActive
                                                    ? `${seg.activeRing} shadow-xs -translate-y-0.5`
                                                    : 'bg-surface-container-low/70 border-outline-soft hover:bg-surface-container-low'
                                            }`}
                                        >
                                            <div className="flex items-center gap-1.5 font-semibold text-on-surface-variant min-w-0">
                                                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.dotClass}`} />
                                                <span className="truncate">{t(seg.label)}</span>
                                            </div>

                                            <div>
                                                <div className="flex items-center justify-between gap-1">
                                                    <div className="flex items-baseline gap-1 min-w-0">
                                                        <span className="text-xl font-extrabold text-on-surface tabular-nums leading-none">
                                                            {seg.count.toLocaleString(numLocale)}
                                                        </span>
                                                        <span className="text-[11px] text-on-surface-muted shrink-0">{t('ngăn')}</span>
                                                    </div>
                                                    <span className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-bold border tabular-nums shrink-0 ${seg.pillClass}`}>
                                                        {seg.pct.toFixed(0)}%
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-on-surface-muted mt-1.5 truncate">{t(seg.desc)}</p>
                                            </div>

                                            <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                                                <div
                                                    style={{ width: `${fillWidth}%` }}
                                                    className={`h-full rounded-full ${seg.barClass} transition-all duration-500`}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
