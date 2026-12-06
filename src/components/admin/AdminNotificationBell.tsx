import { useState } from 'react';
import {
    AlertTriangle,
    Bell,
    Box,
    CheckCheck,
    Clock,
    Cpu,
    CreditCard,
    MessageSquareWarning,
    PackageSearch,
    PackageX,
    RefreshCw,
    RotateCcw,
    ShieldAlert,
    Sparkles,
    Wrench,
    type LucideIcon,
} from 'lucide-react';
import { type NotificationItem } from '../../api/notificationService';
import { useNotificationFeed } from '../../hooks/useNotificationFeed';
import { useLanguage, useT } from '../../i18n';
import type { AdminMenuKey } from './AdminSidebar';

interface AdminNotificationBellProps {
    userRole: string;
    onSelectMenu: (menu: AdminMenuKey) => void;
}

const VALID_MENUS: ReadonlySet<AdminMenuKey> = new Set<AdminMenuKey>([
    'dashboard',
    'bookings',
    'stations',
    'promotions',
    'rbac',
    'users',
    'debt',
    'lockers',
    'devices',
    'occupancy',
    'incidents',
    'reviews',
    'abandoned',
    'reconciliation',
    'refunds',
    'refund-requests',
    'reports',
    'audit',
]);

const URGENT_TYPES = new Set([
    'ADMIN_INCIDENT',
    'ADMIN_DEVICE_OFFLINE',
    'ADMIN_LOCKER_ALERT',
    'ADMIN_ABANDONED',
    'ADMIN_LOST_ITEM',
    'ADMIN_MAINTENANCE',
    'ADMIN_OVERDUE_DEBT',
    'ADMIN_REFUND_REQUEST',
    'INCIDENT_ALERT',
    'OVERDUE_ALERT',
]);

interface NotificationStyle {
    icon: LucideIcon;
    badgeClass: string;
    category: string;
}

const STYLE_MAP: Record<string, NotificationStyle> = {
    ADMIN_INCIDENT: {
        icon: ShieldAlert,
        badgeClass: 'bg-rose-50 text-rose-600 border-rose-200',
        category: 'Sự cố an ninh',
    },
    INCIDENT_ALERT: {
        icon: ShieldAlert,
        badgeClass: 'bg-rose-50 text-rose-600 border-rose-200',
        category: 'Cảnh báo vận hành',
    },
    ADMIN_DEVICE_OFFLINE: {
        icon: Cpu,
        badgeClass: 'bg-red-50 text-red-600 border-red-200',
        category: 'Thiết bị IoT',
    },
    ADMIN_LOCKER_ALERT: {
        icon: Box,
        badgeClass: 'bg-amber-50 text-amber-600 border-amber-200',
        category: 'Trạng thái tủ',
    },
    ADMIN_ABANDONED: {
        icon: PackageX,
        badgeClass: 'bg-orange-50 text-amber-700 border-amber-200',
        category: 'Hành lý 72h',
    },
    ADMIN_MANUAL_REFUND: {
        icon: RotateCcw,
        badgeClass: 'bg-purple-50 text-purple-600 border-purple-200',
        category: 'Hoàn tiền',
    },
    ADMIN_REFUND_REQUEST: {
        icon: RotateCcw,
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        category: 'Hoàn tiền hủy đơn',
    },
    ADMIN_LOST_ITEM: {
        icon: PackageSearch,
        badgeClass: 'bg-blue-50 text-blue-600 border-blue-200',
        category: 'Đồ thất lạc',
    },
    ADMIN_REVIEW_REPORT: {
        icon: MessageSquareWarning,
        badgeClass: 'bg-indigo-50 text-indigo-600 border-indigo-200',
        category: 'Đánh giá',
    },
    ADMIN_OVERDUE_BOOKING: {
        icon: AlertTriangle,
        badgeClass: 'bg-amber-50 text-amber-600 border-amber-200',
        category: 'Đơn quá hạn',
    },
    OVERDUE_ALERT: {
        icon: AlertTriangle,
        badgeClass: 'bg-amber-50 text-amber-600 border-amber-200',
        category: 'Đơn quá hạn',
    },
    ADMIN_MAINTENANCE: {
        icon: Wrench,
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        category: 'Bảo trì',
    },
    ADMIN_OVERDUE_DEBT: {
        icon: CreditCard,
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        category: 'Nợ quá hạn',
    },
    ADMIN_SYSTEM: {
        icon: Sparkles,
        badgeClass: 'bg-emerald-50 text-emerald-600 border-emerald-200',
        category: 'Hệ thống',
    },
};

function formatRelativeTime(isoDate: string, lang: 'VI' | 'EN', t: (k: string, v?: Record<string, string | number>) => string): string {
    const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return t('Vừa xong');
    if (mins < 60) return t('{n} phút trước', { n: mins });
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return t('{n} giờ trước', { n: hrs });
    const days = Math.floor(hrs / 24);
    if (days < 7) return t('{n} ngày trước', { n: days });
    return new Date(isoDate).toLocaleDateString(lang === 'EN' ? 'en-US' : 'vi-VN');
}

function parseMenuTarget(deepLink: string | null | undefined, isAdmin: boolean): AdminMenuKey | null {
    if (!deepLink) return null;
    const query = deepLink.split('?')[1] || '';
    const rawMenu = new URLSearchParams(query).get('menu');
    if (!rawMenu || !VALID_MENUS.has(rawMenu as AdminMenuKey)) return null;
    if (rawMenu === 'reviews' && !isAdmin) return 'dashboard';
    return rawMenu as AdminMenuKey;
}

export default function AdminNotificationBell({ userRole, onSelectMenu }: AdminNotificationBellProps) {
    const t = useT();
    const { lang } = useLanguage();
    const isAdmin = userRole.trim().toLowerCase() === 'admin';
    const [filter, setFilter] = useState<'all' | 'unread' | 'urgent'>('all');
    const {
        open,
        items,
        unreadCount,
        loading,
        refreshing,
        containerRef,
        closeDropdown,
        handleToggleOpen,
        handleManualRefresh,
        markItemRead,
        handleMarkAllRead,
    } = useNotificationFeed({
        channel: 'ops',
        lang,
        storageKey: 'smartlocker_admin_unread_count',
        initialLoading: true,
    });

    const handleItemClick = (item: NotificationItem) => {
        markItemRead(item);
        closeDropdown();

        const targetMenu = parseMenuTarget(item.deepLink, isAdmin);
        if (targetMenu) {
            onSelectMenu(targetMenu);
        }
    };

    const urgentCount = items.filter(i => URGENT_TYPES.has(i.notificationType)).length;
    const displayed = items.filter(item => {
        if (filter === 'unread') return !item.isRead;
        if (filter === 'urgent') return URGENT_TYPES.has(item.notificationType);
        return true;
    });

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                onClick={() => void handleToggleOpen()}
                aria-label={t('Thông báo vận hành')}
                aria-expanded={open}
                title={t('Thông báo vận hành')}
                className={`relative h-8 w-8 inline-flex items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    open
                        ? 'bg-blue-50 border-blue-200 text-blue-600'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
            >
                <Bell className="w-[17px] h-[17px]" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-slate-900">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="fixed sm:absolute right-3 sm:right-0 top-[56px] sm:top-full sm:mt-2 w-[calc(100vw-24px)] sm:w-[390px] max-w-[calc(100vw-24px)] bg-white rounded-2xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                                {isAdmin ? t('Thông báo Admin') : t('Thông báo Staff')}
                            </h3>
                            {unreadCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                                    {t('{count} mới', { count: unreadCount })}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-1">
                            {unreadCount > 0 && (
                                <button
                                    type="button"
                                    onClick={() => void handleMarkAllRead()}
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                                    title={t('Đánh dấu đã đọc tất cả')}
                                >
                                    <CheckCheck className="w-3.5 h-3.5" />
                                    <span>{t('Đọc tất cả')}</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => void handleManualRefresh()}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer"
                                title={t('Làm mới thông báo')}
                                aria-label={t('Làm mới thông báo')}
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                            </button>
                        </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="px-3.5 py-2 border-b border-slate-100 flex items-center gap-1.5 bg-white">
                        <button
                            type="button"
                            onClick={() => setFilter('all')}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                                filter === 'all'
                                    ? 'bg-slate-900 dark:bg-slate-700 text-white'
                                    : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {t('Tất cả')} ({items.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilter('unread')}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                                filter === 'unread'
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {t('Chưa đọc')} ({items.filter(i => !i.isRead).length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setFilter('urgent')}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                                filter === 'urgent'
                                    ? 'bg-rose-600 text-white'
                                    : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {t('Khẩn cấp')} ({urgentCount})
                        </button>
                    </div>

                    {/* Notification Feed */}
                    <div className="max-h-[340px] overflow-y-auto overscroll-contain divide-y divide-slate-100">
                        {loading && items.length === 0 ? (
                            <div className="p-4 space-y-2.5">
                                {[0, 1, 2].map(i => (
                                    <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
                                ))}
                            </div>
                        ) : displayed.length === 0 ? (
                            <div className="py-10 px-5 text-center">
                                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                                    <Bell className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-bold text-slate-800">
                                    {filter === 'unread'
                                        ? t('Không có thông báo chưa đọc')
                                        : filter === 'urgent'
                                            ? t('Không có cảnh báo khẩn cấp')
                                            : t('Chưa có thông báo vận hành')}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-1">
                                    {t('Sự cố, thiết bị IoT, tủ bảo trì, hành lý 72h và phiếu chờ duyệt sẽ hiển thị tại đây.')}
                                </p>
                            </div>
                        ) : (
                            displayed.map(item => {
                                const style = STYLE_MAP[item.notificationType] ?? STYLE_MAP.ADMIN_SYSTEM;
                                const Icon = style.icon;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => handleItemClick(item)}
                                        className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                                            item.isRead
                                                ? 'bg-white hover:bg-slate-50/90'
                                                : 'bg-blue-50/45 hover:bg-blue-50/80'
                                        }`}
                                    >
                                        <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${style.badgeClass}`}>
                                            <Icon className="w-3.5 h-3.5" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2 mb-0.5">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                                    {t(style.category)}
                                                </span>
                                                {!item.isRead && (
                                                    <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                                                )}
                                            </div>
                                            <p className={`text-xs leading-snug line-clamp-1 ${item.isRead ? 'font-semibold text-slate-800' : 'font-bold text-slate-900'}`}>
                                                {item.title}
                                            </p>
                                            <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-snug">
                                                {item.body}
                                            </p>
                                            <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400 font-medium">
                                                <Clock className="w-2.5 h-2.5" />
                                                <span>{formatRelativeTime(item.createdAt, lang, t)}</span>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
