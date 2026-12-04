/**
 * AD-FE-02: UC-A02 — Operations Dashboard
 * Thanh tiến trình phân bổ ngăn tủ (Locker Compartment Allocation) theo thiết kế mockup.
 * Thể hiện trực quan tỷ lệ khoang tủ: Sẵn sàng (Available), Đang dùng (Occupied), Bảo trì (Blocked/Maint).
 */
import { Layers, ArrowUpRight } from 'lucide-react';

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
    const availablePct = totalLockers > 0 ? (availableLockers / totalLockers) * 100 : 0;
    const occupiedPct = totalLockers > 0 ? (occupiedLockers / totalLockers) * 100 : 0;
    const maintPct = totalLockers > 0 ? (maintenanceLockers / totalLockers) * 100 : 0;

    return (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs select-none">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200/60">
                            <Layers className="w-4 h-4" />
                        </span>
                        <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                            Locker Compartment Allocation
                        </h2>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-xs border border-slate-200">
                            {totalLockers.toLocaleString()} Total Units
                        </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                        Tình trạng sử dụng và phân bổ ngăn tủ thông minh theo thời gian thực trên toàn bộ mạng lưới.
                    </p>
                </div>

                {onNavigateOccupancy && (
                    <button
                        type="button"
                        onClick={onNavigateOccupancy}
                        className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0 self-start sm:self-auto"
                    >
                        <span>Phân tích Lấp đầy & Vòng quay</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>

            {isLoading ? (
                <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
            ) : totalLockers === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">Chưa có dữ liệu ô tủ trong hệ thống.</div>
            ) : (
                <div className="space-y-4">
                    {/* Multi-segment Progress Bar */}
                    <div className="w-full h-8 bg-slate-100 rounded-xl overflow-hidden flex p-0.5 gap-0.5 border border-slate-200/60 shadow-inner">
                        {[
                            {
                                key: 'available',
                                pct: availablePct,
                                count: availableLockers,
                                shortLabel: 'AVAILABLE',
                                titlePrefix: 'Sẵn sàng',
                                barClass: 'bg-emerald-500',
                            },
                            {
                                key: 'occupied',
                                pct: occupiedPct,
                                count: occupiedLockers,
                                shortLabel: 'OCCUPIED',
                                titlePrefix: 'Đang dùng',
                                barClass: 'bg-blue-600',
                            },
                            {
                                key: 'maint',
                                pct: maintPct,
                                count: maintenanceLockers,
                                shortLabel: 'MAINT',
                                titlePrefix: 'Bảo trì',
                                barClass: 'bg-rose-500',
                            },
                        ]
                            .filter(seg => seg.count > 0 && seg.pct > 0)
                            .map(seg => {
                                const text =
                                    seg.pct >= 14
                                        ? `${seg.pct.toFixed(1)}% ${seg.shortLabel}`
                                        : seg.pct >= 6
                                            ? `${seg.pct.toFixed(1)}%`
                                            : null;
                                return (
                                    <div
                                        key={seg.key}
                                        style={{ width: `${seg.pct}%` }}
                                        className={`h-full ${seg.barClass} rounded-lg flex items-center justify-center text-white text-xs font-bold whitespace-nowrap overflow-hidden transition-all duration-700 min-w-[8px] shadow-xs ${text ? 'px-2' : ''}`}
                                        title={`${seg.titlePrefix}: ${seg.count} ô (${seg.pct.toFixed(1)}%)`}
                                    >
                                        {text}
                                    </div>
                                );
                            })}
                    </div>

                    {/* Breakdown Stat Pills */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                        {/* Available */}
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <span className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                                <div>
                                    <span className="text-xs font-bold text-slate-500 uppercase">AVAILABLE</span>
                                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                                        {availableLockers.toLocaleString()} <span className="text-xs font-normal text-slate-500">ô</span>
                                    </p>
                                </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200">
                                {availablePct.toFixed(1)}%
                            </span>
                        </div>

                        {/* Occupied */}
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <span className="w-3 h-3 rounded-full bg-blue-600 shrink-0" />
                                <div>
                                    <span className="text-xs font-bold text-slate-500 uppercase">OCCUPIED</span>
                                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                                        {occupiedLockers.toLocaleString()} <span className="text-xs font-normal text-slate-500">ô</span>
                                    </p>
                                </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200">
                                {occupiedPct.toFixed(1)}%
                            </span>
                        </div>

                        {/* Blocked / Maint */}
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <span className="w-3 h-3 rounded-full bg-rose-500 shrink-0" />
                                <div>
                                    <span className="text-xs font-bold text-slate-500 uppercase">BLOCKED / MAINT</span>
                                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                                        {maintenanceLockers.toLocaleString()} <span className="text-xs font-normal text-slate-500">ô</span>
                                    </p>
                                </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200">
                                {maintPct.toFixed(1)}%
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
