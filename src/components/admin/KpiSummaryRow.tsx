/**
 * AD-FE-02: UC-A02 — Operations Dashboard
 * Lưới 8 thẻ KPI vận hành gọn gàng (2 hàng × 4 cột trên desktop), đồng nhất tiếng Việt & căn số tabular-nums.
 */
import {
    Layers,
    CheckCircle2,
    Lock,
    Users,
    Clock,
    WifiOff,
    AlertTriangle,
    Wallet,
} from 'lucide-react';
import type { AdminDashboardStatsDto } from '../../api/adminDashboardService';
import { useLanguage, useT } from '../../i18n';

interface KpiSummaryRowProps {
    stats: AdminDashboardStatsDto | null;
    isLoading: boolean;
}

const formatVND = (val: number): string =>
    new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(val);

export default function KpiSummaryRow({ stats, isLoading }: KpiSummaryRowProps) {
    const t = useT();
    const { lang } = useLanguage();
    const numLocale = lang === 'EN' ? 'en-US' : 'vi-VN';

    const totalStations = stats?.totalStations ?? 0;
    const activeStations = stats?.activeStations ?? 0;
    const maintenanceStations = Math.max(0, totalStations - activeStations);

    const totalLockers = stats?.totalLockers ?? 0;
    const availableLockers = stats?.availableLockers ?? 0;
    const occupiedLockers = stats?.occupiedLockers ?? 0;

    const availablePct = totalLockers > 0 ? ((availableLockers / totalLockers) * 100).toFixed(1) : '0.0';
    const occupiedPct = totalLockers > 0 ? ((occupiedLockers / totalLockers) * 100).toFixed(1) : '0.0';

    const offlineDevices = stats?.offlineIoTDevices ?? 0;
    const openIncidents = stats?.openSecurityIncidents ?? 0;
    const activeBookings = stats?.totalActiveBookings ?? 0;
    const todayRevenue = stats?.todayRevenue ?? 0;
    const monthRevenue = stats?.monthRevenue ?? 0;

    const cards = [
        {
            title: t('Tổng số trạm'),
            icon: Layers,
            iconBg: 'bg-blue-50 text-blue-600 border-blue-200/70',
            accent: 'bg-blue-500',
            value: totalStations.toLocaleString(numLocale),
            subtext: t('{count} ngăn tủ toàn mạng', { count: totalLockers.toLocaleString(numLocale) }),
        },
        {
            title: t('Trạm đang hoạt động'),
            icon: CheckCircle2,
            iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
            accent: 'bg-emerald-500',
            value: `${activeStations}/${totalStations}`,
            subtext: maintenanceStations > 0 ? t('{count} trạm đang bảo trì', { count: maintenanceStations }) : t('100% trạm sẵn sàng'),
            subtextColor: maintenanceStations > 0 ? 'text-amber-600 font-semibold' : 'text-emerald-600 font-medium',
        },
        {
            title: t('Ô tủ sẵn sàng'),
            icon: Lock,
            iconBg: 'bg-teal-50 text-teal-600 border-teal-200/70',
            accent: 'bg-teal-500',
            value: availableLockers.toLocaleString(numLocale),
            badge: `${availablePct}%`,
            badgeClass: 'bg-teal-50 text-teal-700 border-teal-200/80',
            subtext: t('Có thể đặt ngay'),
        },
        {
            title: t('Ô tủ đang sử dụng'),
            icon: Users,
            iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-200/70',
            accent: 'bg-indigo-500',
            value: occupiedLockers.toLocaleString(numLocale),
            badge: `${occupiedPct}%`,
            badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
            subtext: t('Đang lưu trữ hành lý'),
        },
        {
            title: t('Đơn đang hoạt động'),
            icon: Clock,
            iconBg: 'bg-sky-50 text-sky-600 border-sky-200/70',
            accent: 'bg-sky-500',
            value: activeBookings.toLocaleString(numLocale),
            subtext: t('Phiên gửi đồ hiện hành'),
        },
        {
            title: t('Thiết bị mất kết nối'),
            icon: WifiOff,
            iconBg: offlineDevices > 0 ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-slate-100 text-slate-500 border-slate-200',
            accent: offlineDevices > 0 ? 'bg-rose-500' : 'bg-slate-300',
            value: offlineDevices.toLocaleString(numLocale),
            valueColor: offlineDevices > 0 ? 'text-rose-600' : 'text-slate-900',
            subtext: offlineDevices > 0 ? t('Cần kiểm tra thiết bị') : t('Tất cả đang trực tuyến'),
            subtextColor: offlineDevices > 0 ? 'text-rose-600 font-semibold' : 'text-slate-500',
        },
        {
            title: t('Sự cố đang mở'),
            icon: AlertTriangle,
            iconBg: openIncidents > 0 ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-slate-100 text-slate-500 border-slate-200',
            accent: openIncidents > 0 ? 'bg-amber-500' : 'bg-slate-300',
            value: openIncidents.toLocaleString(numLocale),
            valueColor: openIncidents > 0 ? 'text-amber-600' : 'text-slate-900',
            subtext: openIncidents > 0 ? t('{count} phiếu cần xử lý', { count: openIncidents }) : t('Không ghi nhận sự cố'),
            subtextColor: openIncidents > 0 ? 'text-amber-600 font-semibold' : 'text-slate-500',
        },
        {
            title: t('Doanh thu hôm nay'),
            icon: Wallet,
            iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200/70',
            accent: 'bg-emerald-500',
            value: formatVND(todayRevenue),
            valueColor: 'text-emerald-700',
            subtext: `${t('Tháng này')}: ${formatVND(monthRevenue)}`,
            isCurrency: true,
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {cards.map((card) => {
                const Icon = card.icon;
                return (
                    <div
                        key={card.title}
                        className="relative overflow-hidden bg-surface-container-lowest border border-outline-soft rounded-2xl p-4 shadow-xs hover:shadow-elevation-2 hover:border-outline-variant transition-all flex flex-col justify-between"
                    >
                        <div className={`absolute top-0 left-0 right-0 h-0.5 ${card.accent} opacity-75`} />

                        <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-500 leading-snug">
                                {card.title}
                            </span>
                            <span className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}>
                                <Icon className="w-4 h-4" />
                            </span>
                        </div>

                        <div className="mt-3">
                            {isLoading ? (
                                <div className="h-7 w-24 bg-slate-100 rounded-lg animate-pulse" />
                            ) : (
                                <div className="flex items-baseline gap-2 flex-wrap">
                                    <p
                                        className={`font-extrabold tracking-tight tabular-nums ${
                                            card.isCurrency ? 'text-lg sm:text-xl' : 'text-2xl'
                                        } ${card.valueColor || 'text-slate-900'}`}
                                    >
                                        {card.value}
                                    </p>
                                    {card.badge && (
                                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${card.badgeClass}`}>
                                            {card.badge}
                                        </span>
                                    )}
                                </div>
                            )}
                            <p
                                className={`text-xs mt-1 truncate ${card.subtextColor || 'text-slate-500'}`}
                                title={card.subtext}
                            >
                                {card.subtext}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
