import apiClient from './client';
import type { ApiResponse } from './authService';

export interface NotificationItem {
    id: string;
    bookingId?: string | null;
    notificationType: string;
    title: string;
    body: string;
    deepLink?: string | null;
    isRead: boolean;
    readAt?: string | null;
    createdAt: string;
}

export interface NotificationFeed {
    items: NotificationItem[];
    unreadCount: number;
}

const notificationService = {
    async getNotifications(lang: 'VI' | 'EN' = 'VI'): Promise<NotificationFeed> {
        const res = await apiClient.get<ApiResponse<NotificationFeed>>('/api/notifications', {
            params: { lang: lang.toLowerCase() },
        });
        return res.data?.data ?? { items: [], unreadCount: 0 };
    },

    async markAsRead(id: string): Promise<void> {
        await apiClient.patch(`/api/notifications/${id}/read`);
    },

    async markAllAsRead(): Promise<void> {
        await apiClient.patch('/api/notifications/read-all');
    },
};

export default notificationService;
