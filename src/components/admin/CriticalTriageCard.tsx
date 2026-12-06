/**
 * AD-FE-02: UC-A02 — Operations Dashboard
 * Component hiển thị Cảnh báo sự cố khẩn cấp: Real-time Critical Triage.
 * Thể hiện danh sách sự cố phần cứng, lỗi ô tủ hoặc mất kết nối thiết bị theo thời gian thực.
 */
import { useMemo, useState } from 'react';
import { ShieldAlert, CheckCircle2, MapPin, Wrench, Search, RotateCcw, ArrowUpRight } from 'lucide-react';
import type { IncidentDto } from '../../api/adminDashboardService';
import Pagination, { usePagination } from './Pagination';
import { useLanguage, useT } from '../../i18n';

interface CriticalTriageCardProps {
    incidents: IncidentDto[];
    maintenanceLockers: number;
    isLoading: boolean;
    onNavigateIncidents?: () => void;
}

const INCIDENT_PAGE_SIZE = 9;
type TriageSeverityFilter = 'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export default function CriticalTriageCard({
    incidents,
    maintenanceLockers,
    isLoading,
    onNavigateIncidents,
}: CriticalTriageCardProps) {
    const t = useT();
    const { lang } = useLanguage();
    const numLocale = lang === 'EN' ? 'en-US' : 'vi-VN';
    const [searchQuery, setSearchQuery] = useState('');
    const [severityFilter, setSeverityFilter] = useState<TriageSeverityFilter>('ALL');

    const filteredIncidents = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return incidents.filter((item) => {
            const matchSeverity =
                severityFilter === 'ALL' ||
                (item.severity || '').toUpperCase() === severityFilter;
            if (!matchSeverity) return false;
            if (!q) return true;
            return (
                (item.stationName || '').toLowerCase().includes(q) ||
                (item.lockerCode || '').toLowerCase().includes(q) ||
                (item.type || '').toLowerCase().includes(q) ||
                (item.description || '').toLowerCase().includes(q)
            );
        });
    }, [incidents, searchQuery, severityFilter]);

    const hasActiveFilter = searchQuery.trim() !== '' || severityFilter !== 'ALL';
    const resetFilters = () => {
        setSearchQuery('');
        setSeverityFilter('ALL');
    };

    const { page, setPage, totalPages, pageItems, from, to } = usePagination(filteredIncidents, INCIDENT_PAGE_SIZE);
    const criticalCount = incidents.filter(
        (i) => i.severity?.toUpperCase() === 'CRITICAL' || i.severity?.toUpperCase() === 'HIGH'
    ).length;

    return (
        <div className="bg-surface-container-lowest border border-outline-soft rounded-2xl p-5 shadow-xs flex flex-col justify-between h-full select-none">
            {/* Header */}
            <div>
                <div className="flex items-start gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-500/30 flex items-center justify-center shrink-0">
                        <ShieldAlert className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-sm font-bold text-on-surface tracking-tight">{t('Sự cố nghiêm trọng thời gian thực')}</h2>
                            <span
                                className={`px-2 py-0.5 rounded-full font-bold text-xs border tabular-nums ${
                                    incidents.length > 0
                                        ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                                        : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30'
                                }`}
                            >
                                {hasActiveFilter ? `${filteredIncidents.length}/${incidents.length}` : `${incidents.length} ${t('đang mở')}`}
                            </span>
                            {criticalCount > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold text-xs border border-rose-200 dark:border-rose-500/30 tabular-nums">
                                    {criticalCount} P1 Critical
                                </span>
                            )}
                        </div>
                        <p className="text-xs text-on-surface-muted mt-0.5">
                            {t('Giám sát lỗi phần cứng, kẹt khóa điện tử & bảo trì')}
                        </p>
                    </div>
                </div>

                {incidents.length > 0 && (
                    <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2">
                        <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={t('Lọc theo trạm, ô tủ, loại sự cố...')}
                                aria-label={t('Tìm kiếm sự cố trên bảng điều khiển')}
                                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                            />
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                            {(
                                [
                                    { key: 'ALL', label: 'Tất cả' },
                                    { key: 'CRITICAL', label: 'Critical' },
                                    { key: 'HIGH', label: 'High' },
                                    { key: 'MEDIUM', label: 'Medium' },
                                    { key: 'LOW', label: 'Low' },
                                ] as { key: TriageSeverityFilter; label: string }[]
                            ).map((opt) => (
                                <button
                                    key={opt.key}
                                    type="button"
                                    onClick={() => setSeverityFilter(opt.key)}
                                    className={`px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                                        severityFilter === opt.key
                                            ? opt.key === 'CRITICAL'
                                                ? 'bg-rose-600 text-white'
                                                : opt.key === 'HIGH'
                                                ? 'bg-rose-100 text-rose-800'
                                                : opt.key === 'MEDIUM'
                                                ? 'bg-amber-100 text-amber-800'
                                                : 'bg-primary-container text-white'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    {t(opt.label)}
                                </button>
                            ))}
                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    title={t('Xóa bộ lọc')}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                >
                                    <RotateCcw className="w-3 h-3" />
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {isLoading ? (
                <div className="flex-1 py-12 flex flex-col items-center justify-center space-y-2">
                    <div className="w-7 h-7 rounded-full border-2 border-rose-500/20 border-t-rose-500 animate-spin" />
                    <p className="text-xs text-slate-500">{t('Đang quét danh sách sự cố...')}</p>
                </div>
            ) : incidents.length === 0 ? (
                <div className="flex-1 flex flex-col justify-center gap-3 my-4">
                    <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-500/25 flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl bg-emerald-100/80 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">{t('Không ghi nhận sự cố hoạt động')}</p>
                            <p className="text-xs text-emerald-700/90 dark:text-emerald-300/80 mt-0.5">
                                {t('Tất cả thiết bị phần cứng và khóa điện tử đang vận hành ổn định.')}
                            </p>
                        </div>
                    </div>

                    {maintenanceLockers > 0 && (
                        <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-500/25 flex items-center gap-3">
                            <span className="w-9 h-9 rounded-xl bg-amber-100/70 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-200/80 dark:border-amber-500/30 flex items-center justify-center shrink-0">
                                <Wrench className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                                    {t('{count} ô tủ đang tạm bảo dưỡng', { count: maintenanceLockers.toLocaleString(numLocale) })}
                                </p>
                                <p className="text-xs text-amber-700 dark:text-amber-300/85 mt-0.5">
                                    {t('Đang được cách ly khỏi luồng đặt chỗ để kỹ thuật viên kiểm tra.')}
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            ) : filteredIncidents.length === 0 ? (
                <div className="my-6 p-5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                    <p className="text-xs font-semibold text-slate-600">{t('Không có sự cố khớp bộ lọc hiện tại.')}</p>
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition cursor-pointer"
                    >
                        <RotateCcw className="w-3 h-3" />
                        {t('Xóa lọc')}
                    </button>
                </div>
            ) : (
                <div className="my-3 space-y-2.5 max-h-64 overflow-y-auto pr-1 scrollbar-thin">
                    {pageItems.map((item) => {
                        const isCritical =
                            item.severity?.toUpperCase() === 'CRITICAL' || item.severity?.toUpperCase() === 'HIGH';

                        return (
                            <div
                                key={item.id}
                                className={`p-3 rounded-xl border text-xs flex flex-col gap-2 transition ${
                                    isCritical
                                        ? 'bg-rose-50/40 border-rose-200/80 hover:bg-rose-50/70'
                                        : 'bg-slate-50/60 border-slate-200/80 hover:bg-slate-50'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className={`px-1.5 py-0.5 rounded font-extrabold text-xs uppercase tracking-wider ${
                                                isCritical
                                                    ? 'bg-rose-600 text-white'
                                                    : 'bg-amber-100 text-amber-800 border border-amber-300/60'
                                            }`}
                                        >
                                            {item.severity || 'ELEVATED'}
                                        </span>
                                        <span className="font-bold text-slate-800">{item.type || t('Lỗi ô tủ')}</span>
                                        <span className="text-xs text-slate-500 font-mono">
                                            {item.lockerCode ? `Bay: ${item.lockerCode}` : ''}
                                        </span>
                                    </div>
                                    <span className="text-xs text-slate-500 font-mono">
                                        {item.createdAt ? new Date(item.createdAt).toLocaleTimeString(numLocale) : ''}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2 text-slate-500 text-xs">
                                    <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                                    <span className="truncate">{item.stationName || t('Trạm SmartLocker')}</span>
                                </div>

                                {item.description && (
                                    <p className="text-xs text-slate-600 bg-white p-2 rounded-lg border border-slate-200/80">
                                        {item.description}
                                    </p>
                                )}
                            </div>
                        );
                    })}

                </div>
            )}
            {filteredIncidents.length > 0 && (
                <Pagination page={page} totalPages={totalPages} total={filteredIncidents.length} from={from} to={to} onPageChange={setPage} label="sự cố" />
            )}

            {/* Footer Notice */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>{t('Cứu hộ từ xa sẵn sàng · Phân loại v2.1')}</span>
                {onNavigateIncidents ? (
                    <button
                        type="button"
                        onClick={onNavigateIncidents}
                        className="inline-flex items-center gap-0.5 font-semibold text-blue-600 hover:underline cursor-pointer shrink-0"
                    >
                        <span>{t('Trung tâm sự cố')}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                ) : (
                    <span className="text-xs font-semibold text-blue-600 shrink-0">{t('Trung tâm sự cố')}</span>
                )}
            </div>
        </div>
    );
}
