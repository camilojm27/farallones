import axios from '../utils/axios';
import type {
    AppNotification,
    NotificationPage,
    NotificationPreferences,
    NotificationPreferencesUpdate,
} from '../types';

export interface ListNotificationsParams {
    cursor?: string | null;
    unreadOnly?: boolean;
    perPage?: number;
}

/**
 * FARA-26 — the user's notification inbox. Read-only plus read state: the
 * app never sends notifications, the platform does.
 */
export const NotificationService = {
    list: async ({ cursor, unreadOnly, perPage = 20 }: ListNotificationsParams = {}): Promise<NotificationPage> => {
        const params: Record<string, string | number> = { per_page: perPage };
        if (cursor) params.cursor = cursor;
        if (unreadOnly) params.filter = 'unread';
        const response = await axios.get<NotificationPage>('/me/notifications', { params });
        return response.data;
    },

    /** The bell only needs the counter, so it asks for the smallest possible page. */
    unreadCount: async (): Promise<number> => {
        const page = await NotificationService.list({ unreadOnly: true, perPage: 1 });
        return page.meta.unread_count;
    },

    markRead: async (id: string): Promise<{ notification: AppNotification; unreadCount: number }> => {
        const response = await axios.patch<{ data: AppNotification; meta: { unread_count: number } }>(
            `/me/notifications/${id}/read`,
        );
        return { notification: response.data.data, unreadCount: response.data.meta.unread_count };
    },

    /**
     * `upToId` is the newest notification on screen, so one that arrived
     * after the inbox loaded stays unread.
     */
    markAllRead: async (upToId?: string): Promise<number> => {
        const response = await axios.patch<{ meta: { unread_count: number } }>(
            '/me/notifications/read-all',
            upToId ? { up_to_id: upToId } : {},
        );
        return response.data.meta.unread_count;
    },

    getPreferences: async (): Promise<NotificationPreferences> => {
        const response = await axios.get<{ data: NotificationPreferences }>('/me/notification-preferences');
        return response.data.data;
    },

    updatePreferences: async (update: NotificationPreferencesUpdate): Promise<NotificationPreferences> => {
        const response = await axios.patch<{ data: NotificationPreferences }>('/me/notification-preferences', update);
        return response.data.data;
    },
};
