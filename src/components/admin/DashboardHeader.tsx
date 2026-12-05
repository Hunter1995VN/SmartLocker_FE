/**
 * AD-FE-02: UC-A02 — Operations Dashboard
 * Header điều khiển gọn gàng của trang Tổng quan vận hành (Admin & Staff).
 */
import { RefreshCw, WifiOff, AlertTriangle, ShieldCheck, CheckCircle2, Clock } from 'lucide-react';
import { useLanguage, useT } from '../../i18n';

interface DashboardHeaderProps {
    role: string;
    offlineDevicesCount: number;
    openIncidentsCount: number;
    lastUpdated: Date | null;
    isRefreshing: boolean;
    onRefresh: () => void;
}

export default function DashboardHeader({
    role,
    offlineDevicesCount,
    openIncidentsCount,
    lastUpdated,
    isRefreshing,
    onRefresh,
}: DashboardHeaderProps) {
    const t = useT();
    const { lang } = useLanguage();
    const isAdmin = role.toLowerCase() === 'admin';
    const updatedTime = lastUpdated
        ? lastUpdated.toLocaleTimeString(lang === 'EN' ? 'en-US' : 'vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : '--:--:--';

    return (
        <div className="bg-white border border-slate-200/90 rounded-2xl px-5 py-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Left: Title, role badge & last sync */}
            <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                        {t('Tổng quan vận hành')}
                    </h1>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 text-xs font-bold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {isAdmin ? t('Quản trị viên') : t('Nhân viên trạm')}
                    </span>
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                        {t('Giám sát doanh thu, công suất tủ và kết nối IoT theo thời gian thực')} · {t('Cập nhật lúc')}{' '}
                        <strong className="font-mono text-slate-700">{updatedTime}</strong>
                    </span>
                </p>
            </div>

            {/* Right: Clean status pills & Refresh */}
            <div className="flex items-center gap-2 flex-wrap shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-semibold text-xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {t('Hệ thống trực tuyến')}
                </span>

                {offlineDevicesCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-xs">
                        <WifiOff className="w-3.5 h-3.5 text-rose-600" />
                        {t('{count} thiết bị mất kết nối', { count: offlineDevicesCount })}
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 text-slate-600 border border-slate-200/80 font-medium text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        {t('IoT ổn định')}
                    </span>
                )}

                {openIncidentsCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 font-semibold text-xs">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        {t('{count} sự cố đang mở', { count: openIncidentsCount })}
                    </span>
                )}

                <button
                    type="button"
                    disabled={isRefreshing}
                    onClick={onRefresh}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-xs transition active:scale-[0.98] disabled:opacity-50 cursor-pointer text-xs"
                >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>{t('Làm mới')}</span>
                </button>
            </div>
        </div>
    );
}
