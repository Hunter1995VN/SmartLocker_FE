import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Bell,
    CheckCheck,
    CheckCircle2,
    Package,
    AlertTriangle,
    XCircle,
    Sparkles,
    Settings,
    KeyRound,
    ShieldCheck,
    Ticket,
    Clock,
} from 'lucide-react';
import notificationService, { type NotificationItem } from '../../api/notificationService';
import { useLanguage, useT } from '../../i18n';

interface NotificationBellProps {
    onNavigate: (page: string, data?: any) => void;
    onOpenPreferences: () => void;
}

function formatRelativeTime(isoDate: string, lang: 'VI' | 'EN'): string {
    const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return lang === 'EN' ? 'Just now' : 'Vừa xong';
    if (mins < 60) return lang === 'EN' ? `${mins}m ago` : `${mins} phút trước`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return lang === 'EN' ? `${hrs}h ago` : `${hrs} giờ trước`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return lang === 'EN' ? `${days}d ago` : `${days} ngày trước`;
    return new Date(isoDate).toLocaleDateString(lang === 'EN' ? 'en-US' : 'vi-VN');
}

function getNotificationStyle(type: string) {
    switch (type) {
        case 'OVERDUE_ALERT':
            return {
                icon: AlertTriangle,
                bg: 'bg-rose-50 text-rose-600 border-rose-200',
            };
        case 'BOOKING_CONFIRMED':
            return {
                icon: CheckCircle2,
                bg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
            };
        case 'CHECK_IN_STORED':
            return {
                icon: Package,
                bg: 'bg-blue-50 text-blue-600 border-blue-200',
            };
        case 'BOOKING_COMPLETED':
            return {
                icon: CheckCircle2,
                bg: 'bg-teal-50 text-teal-600 border-teal-200',
            };
        case 'BOOKING_CANCELLED':
        case 'BOOKING_EXPIRED':
            return {
                icon: XCircle,
                bg: 'bg-slate-100 text-slate-600 border-slate-200',
            };
        case 'WELCOME_SYSTEM':
            return {
                icon: Sparkles,
                bg: 'bg-indigo-50 text-indigo-600 border-indigo-200',
            };
        case 'SECURITY_PASSWORD_CHANGED':
        case 'SECURITY_PASSWORD_RESET':
            return {
                icon: KeyRound,
                bg: 'bg-amber-50 text-amber-600 border-amber-200',
            };
        case 'SECURITY_PROFILE_UPDATED':
            return {
                icon: ShieldCheck,
                bg: 'bg-sky-50 text-sky-600 border-sky-200',
            };
        case 'PROMO_VOUCHER_NEW':
            return {
                icon: Ticket,
                bg: 'bg-purple-50 text-purple-600 border-purple-200',
            };
        case 'CHECKIN_REMINDER':
        case 'EXPIRY_WARNING':
            return {
                icon: Clock,
                bg: 'bg-amber-50 text-amber-600 border-amber-200',
            };
        default:
            return {
                icon: Bell,
                bg: 'bg-blue-50 text-blue-600 border-blue-200',
            };
    }
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
    onNavigate,
    onOpenPreferences,
}) => {
    const t = useT();
    const { lang } = useLanguage();
    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState<'all' | 'unread'>('all');
    const [items, setItems] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState<number>(() => {
        try {
            return Number(sessionStorage.getItem('smartlocker_unread_count') || '0') || 0;
        } catch {
            return 0;
        }
    });
    const [loading, setLoading] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const updateUnreadCount = useCallback((next: number | ((prev: number) => number)) => {
        setUnreadCount((prev) => {
            const resolved = typeof next === 'function' ? next(prev) : next;
            try {
                sessionStorage.setItem('smartlocker_unread_count', String(resolved));
            } catch {
                // Ignore storage error
            }
            return resolved;
        });
    }, []);

    const loadNotifications = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const feed = await notificationService.getNotifications(lang);
            setItems(feed.items);
            updateUnreadCount(feed.unreadCount);
        } catch {
            // Keep previous state silently on network hiccup
        } finally {
            if (!silent) setLoading(false);
        }
    }, [lang, updateUnreadCount]);

    useEffect(() => {
        void loadNotifications(false);
        const timer = window.setInterval(() => void loadNotifications(true), 15000);
        const onFocus = () => void loadNotifications(true);
        const onRefresh = () => void loadNotifications(true);
        window.addEventListener('focus', onFocus);
        window.addEventListener('smartlocker:notifications-refresh', onRefresh);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener('focus', onFocus);
            window.removeEventListener('smartlocker:notifications-refresh', onRefresh);
        };
    }, [loadNotifications]);

    const closeDropdown = useCallback(() => {
        setOpen(false);
        setItems((prev) => prev.map((x) => (x.isRead ? x : { ...x, isRead: true })));
        updateUnreadCount(0);
    }, [updateUnreadCount]);

    useEffect(() => {
        if (!open) return;
        const onClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                closeDropdown();
            }
        };
        document.addEventListener('mousedown', onClickOutside);
        return () => document.removeEventListener('mousedown', onClickOutside);
    }, [open, closeDropdown]);

    const handleToggleOpen = async () => {
        if (open) {
            closeDropdown();
            return;
        }
        setOpen(true);
        await loadNotifications(true);
        // Opening the bell means the user is reading their feed:
        // clear badge & persist read state in DB while keeping unread dots visible until dropdown closes.
        updateUnreadCount(0);
        notificationService.markAllAsRead().catch(() => {});
    };

    const handleItemClick = async (item: NotificationItem) => {
        if (!item.isRead) {
            setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, isRead: true } : x)));
            updateUnreadCount((c) => Math.max(0, c - 1));
            notificationService.markAsRead(item.id).catch(() => {});
        }
        closeDropdown();

        const link = item.deepLink || '';
        if (link.startsWith('/booking-detail')) {
            const bookingId = new URLSearchParams(link.split('?')[1] || '').get('bookingId') || item.bookingId;
            if (bookingId) onNavigate('booking-detail', { bookingId });
            else onNavigate('my-bookings');
        } else if (link.startsWith('/overdue-debt')) {
            onNavigate('overdue-debt');
        } else if (link.startsWith('/my-bookings')) {
            onNavigate('my-bookings');
        } else if (link.startsWith('/find-station')) {
            onNavigate('find-station');
        } else if (link.startsWith('/profile')) {
            onNavigate('profile');
        }
    };

    const handleMarkAllRead = async () => {
        if (unreadCount === 0) return;
        setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
        updateUnreadCount(0);
        try {
            await notificationService.markAllAsRead();
        } catch {
            void loadNotifications(true);
        }
    };

    const displayed = filter === 'unread' ? items.filter((i) => !i.isRead) : items;

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                onClick={() => void handleToggleOpen()}
                aria-label={t('Thông báo')}
                aria-expanded={open}
                className={`relative p-2 rounded-xl border transition-all cursor-pointer ${
                    open
                        ? 'bg-blue-50 border-blue-200 text-blue-600'
                        : 'bg-white border-surface-container text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
            >
                <Bell className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm ring-2 ring-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="fixed sm:absolute right-3 sm:right-0 top-[64px] sm:top-full sm:mt-2 w-[calc(100vw-24px)] sm:w-[360px] bg-white rounded-2xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden animate-fade-in-down">
                    {/* Header */}
                    <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900">{t('Thông báo')}</h3>
                            {unreadCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                                    {unreadCount} {t('mới')}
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
                                onClick={() => {
                                    closeDropdown();
                                    onOpenPreferences();
                                }}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors cursor-pointer"
                                title={t('Kênh nhận thông báo')}
                                aria-label={t('Kênh nhận thông báo')}
                            >
                                <Settings className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="px-3.5 py-1.5 border-b border-slate-100 flex items-center gap-1.5 bg-white">
                        <button
                            type="button"
                            onClick={() => setFilter('all')}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                                filter === 'all'
                                    ? 'bg-slate-900 text-white'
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
                            {t('Chưa đọc')} ({items.filter((i) => !i.isRead).length})
                        </button>
                    </div>

                    {/* Notification List */}
                    <div className="max-h-[260px] overflow-y-auto overscroll-contain divide-y divide-slate-100 [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]">
                        {loading && items.length === 0 ? (
                            <div className="p-4 space-y-2.5">
                                {[0, 1, 2].map((i) => (
                                    <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
                                ))}
                            </div>
                        ) : displayed.length === 0 ? (
                            <div className="py-8 px-5 text-center">
                                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                                    <Bell className="w-5 h-5" />
                                </div>
                                <p className="text-xs font-bold text-slate-800">
                                    {filter === 'unread' ? t('Không có thông báo chưa đọc') : t('Bạn chưa có thông báo nào')}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-1">
                                    {t('Cập nhật đặt tủ, mở tủ và hoàn tiền sẽ xuất hiện tại đây.')}
                                </p>
                            </div>
                        ) : (
                            displayed.map((item) => {
                                const style = getNotificationStyle(item.notificationType);
                                const Icon = style.icon;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => void handleItemClick(item)}
                                        className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors cursor-pointer ${
                                            item.isRead
                                                ? 'bg-white hover:bg-slate-50/90'
                                                : 'bg-blue-50/45 hover:bg-blue-50/80'
                                        }`}
                                    >
                                        <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${style.bg}`}>
                                            <Icon className="w-3.5 h-3.5" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className={`text-xs leading-snug line-clamp-1 ${item.isRead ? 'font-semibold text-slate-800' : 'font-bold text-slate-900'}`}>
                                                    {item.title}
                                                </p>
                                                {!item.isRead && (
                                                    <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1" />
                                                )}
                                            </div>
                                            <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2 leading-snug">
                                                {item.body}
                                            </p>
                                            <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400 font-medium">
                                                <Clock className="w-2.5 h-2.5" />
                                                <span>{formatRelativeTime(item.createdAt, lang)}</span>
                                            </div>
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>

                    {/* Footer */}
                    <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                        <button
                            type="button"
                            onClick={() => {
                                closeDropdown();
                                onOpenPreferences();
                            }}
                            className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1.5 cursor-pointer"
                        >
                            <Settings className="w-3.5 h-3.5" />
                            <span>{t('Cài đặt kênh nhận thông báo')}</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;
