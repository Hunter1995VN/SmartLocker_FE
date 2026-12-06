import { useCallback, useEffect, useRef, useState } from 'react';
import notificationService, { type NotificationItem } from '../api/notificationService';
import { notificationSignalR, type NotificationChannel } from '../services/notificationSignalR';

interface UseNotificationFeedOptions {
    channel: NotificationChannel;
    lang: 'VI' | 'EN';
    storageKey: string;
    initialLoading?: boolean;
}

/**
 * Shared real-time notification feed hook with SignalR push, fallback polling,
 * optimistic mark-read on open/click, and race-condition guards so stale polls
 * never restore unread badges back above 0.
 */
export function useNotificationFeed({
    channel,
    lang,
    storageKey,
    initialLoading = false,
}: UseNotificationFeedOptions) {
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState<number>(() => {
        try {
            return Number(sessionStorage.getItem(storageKey) || '0') || 0;
        } catch {
            return 0;
        }
    });
    const [loading, setLoading] = useState(initialLoading);
    const [refreshing, setRefreshing] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const openRef = useRef(false);
    const itemsRef = useRef<NotificationItem[]>([]);
    const readEpochRef = useRef(0);
    const markAllPendingRef = useRef(0);
    const locallyReadIdsRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        itemsRef.current = items;
    }, [items]);

    const updateUnreadCount = useCallback((next: number | ((prev: number) => number)) => {
        setUnreadCount((prev) => {
            const resolved = typeof next === 'function' ? next(prev) : next;
            try {
                sessionStorage.setItem(storageKey, String(resolved));
            } catch {
                // Ignore storage errors
            }
            return resolved;
        });
    }, [storageKey]);

    const mergeLocalRead = useCallback((list: NotificationItem[]) => {
        if (locallyReadIdsRef.current.size === 0) return list;
        return list.map((x) => (locallyReadIdsRef.current.has(x.id) ? { ...x, isRead: true } : x));
    }, []);

    const loadNotifications = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        const startEpoch = readEpochRef.current;
        try {
            const feed = await notificationService.getNotifications(lang);
            if (startEpoch !== readEpochRef.current || markAllPendingRef.current > 0) {
                return;
            }
            const merged = mergeLocalRead(feed.items);
            setItems(merged);
            updateUnreadCount(merged.filter((i) => !i.isRead).length);
        } catch {
            // Keep previous feed on transient network errors
        } finally {
            if (!silent) setLoading(false);
        }
    }, [lang, mergeLocalRead, updateUnreadCount]);

    useEffect(() => {
        let cancelled = false;
        const init = async () => {
            if (!initialLoading) setLoading(true);
            const startEpoch = readEpochRef.current;
            try {
                const feed = await notificationService.getNotifications(lang);
                if (cancelled || startEpoch !== readEpochRef.current || markAllPendingRef.current > 0) return;
                const merged = mergeLocalRead(feed.items);
                setItems(merged);
                updateUnreadCount(merged.filter((i) => !i.isRead).length);
            } catch {
                // Keep previous feed on transient network errors
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        void init();

        const timer = window.setInterval(() => void loadNotifications(true), 30000);
        const onRefresh = () => void loadNotifications(true);
        const unsubscribeSignalR = notificationSignalR.subscribe(channel, onRefresh);
        window.addEventListener('focus', onRefresh);
        window.addEventListener('smartlocker:notifications-refresh', onRefresh);
        return () => {
            cancelled = true;
            window.clearInterval(timer);
            unsubscribeSignalR();
            window.removeEventListener('focus', onRefresh);
            window.removeEventListener('smartlocker:notifications-refresh', onRefresh);
        };
    }, [channel, initialLoading, lang, loadNotifications, mergeLocalRead, updateUnreadCount]);

    const closeDropdown = useCallback(() => {
        openRef.current = false;
        setOpen(false);
        const hasUnread = itemsRef.current.some((x) => !x.isRead);
        setItems((prev) => prev.map((x) => (x.isRead ? x : { ...x, isRead: true })));
        updateUnreadCount(0);
        if (hasUnread) {
            readEpochRef.current += 1;
            markAllPendingRef.current += 1;
            notificationService.markAllAsRead()
                .then(() => {
                    locallyReadIdsRef.current.clear();
                })
                .catch(() => {})
                .finally(() => {
                    markAllPendingRef.current = Math.max(0, markAllPendingRef.current - 1);
                });
        }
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

    const handleToggleOpen = useCallback(async () => {
        if (open) {
            closeDropdown();
            return;
        }
        openRef.current = true;
        setOpen(true);
        readEpochRef.current += 1;
        const openEpoch = readEpochRef.current;
        markAllPendingRef.current += 1;
        // Opening the bell means the user is reading their feed:
        // clear badge to 0 immediately while keeping unread dots visible until dropdown closes.
        updateUnreadCount(0);
        try {
            try {
                const feed = await notificationService.getNotifications(lang);
                if (openEpoch === readEpochRef.current) {
                    const merged = mergeLocalRead(feed.items);
                    setItems(openRef.current ? merged : merged.map((x) => ({ ...x, isRead: true })));
                }
            } catch {
                // Keep existing items on refresh failure
            }
            await notificationService.markAllAsRead();
            locallyReadIdsRef.current.clear();
        } catch {
            // Keep optimistic 0 count
        } finally {
            markAllPendingRef.current = Math.max(0, markAllPendingRef.current - 1);
        }
    }, [closeDropdown, lang, mergeLocalRead, open, updateUnreadCount]);

    const handleManualRefresh = useCallback(async () => {
        if (refreshing) return;
        setRefreshing(true);
        await loadNotifications(true);
        setRefreshing(false);
    }, [loadNotifications, refreshing]);

    const markItemRead = useCallback((item: NotificationItem) => {
        if (item.isRead) return;
        readEpochRef.current += 1;
        locallyReadIdsRef.current.add(item.id);
        setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, isRead: true } : x)));
        updateUnreadCount((c) => Math.max(0, c - 1));
        notificationService.markAsRead(item.id).catch(() => {});
    }, [updateUnreadCount]);

    const handleMarkAllRead = useCallback(async () => {
        readEpochRef.current += 1;
        markAllPendingRef.current += 1;
        setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
        updateUnreadCount(0);
        try {
            await notificationService.markAllAsRead();
            locallyReadIdsRef.current.clear();
        } catch {
            // Keep optimistic state
        } finally {
            markAllPendingRef.current = Math.max(0, markAllPendingRef.current - 1);
        }
    }, [updateUnreadCount]);

    return {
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
    };
}
