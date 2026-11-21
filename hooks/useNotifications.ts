import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { NotificationService } from '../services/NotificationService';
import type {
    AppNotification,
    NotificationPage,
    NotificationPreferences,
    NotificationPreferencesUpdate,
} from '../types';

export const notificationKeys = {
    all: ['notifications'] as const,
    inbox: () => [...notificationKeys.all, 'inbox'] as const,
    unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
    preferences: () => [...notificationKeys.all, 'preferences'] as const,
};

/**
 * FARA-26 — no WebSockets in the MVP: the badge refreshes when the app comes
 * back to the foreground (see `lib/queryClient.ts`), when the inbox opens, and
 * on pull to refresh.
 */
export function useUnreadNotificationCount(enabled = true) {
    return useQuery({
        queryKey: notificationKeys.unreadCount(),
        queryFn: () => NotificationService.unreadCount(),
        enabled,
        refetchOnWindowFocus: true,
    });
}

export function useNotificationInbox() {
    const qc = useQueryClient();
    return useInfiniteQuery({
        queryKey: notificationKeys.inbox(),
        initialPageParam: null as string | null,
        queryFn: async ({ pageParam }) => {
            const page = await NotificationService.list({ cursor: pageParam });
            qc.setQueryData(notificationKeys.unreadCount(), page.meta.unread_count);
            return page;
        },
        getNextPageParam: (last) => last.meta.next_cursor,
        refetchOnWindowFocus: true,
    });
}

type InboxData = InfiniteData<NotificationPage, string | null>;

function patchInbox(data: InboxData | undefined, update: (n: AppNotification) => AppNotification): InboxData | undefined {
    if (!data) return data;
    return { ...data, pages: data.pages.map((p) => ({ ...p, data: p.data.map(update) })) };
}

export function useMarkNotificationRead() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => NotificationService.markRead(id),
        onSuccess: ({ notification, unreadCount }) => {
            qc.setQueryData<InboxData>(notificationKeys.inbox(), (data) =>
                patchInbox(data, (n) => (n.id === notification.id ? notification : n)),
            );
            qc.setQueryData(notificationKeys.unreadCount(), unreadCount);
        },
    });
}

export function useMarkAllNotificationsRead() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (upToId?: string) => NotificationService.markAllRead(upToId),
        onSuccess: (unreadCount, upToId) => {
            const readAt = new Date().toISOString();
            qc.setQueryData<InboxData>(notificationKeys.inbox(), (data) => {
                if (!data) return data;
                // The inbox is newest first: everything from `upToId` down was on screen.
                let reached = !upToId;
                return {
                    ...data,
                    pages: data.pages.map((p) => ({
                        ...p,
                        data: p.data.map((n) => {
                            if (n.id === upToId) reached = true;
                            return reached && !n.read_at ? { ...n, read_at: readAt } : n;
                        }),
                    })),
                };
            });
            qc.setQueryData(notificationKeys.unreadCount(), unreadCount);
        },
    });
}

export function useNotificationPreferences() {
    return useQuery({
        queryKey: notificationKeys.preferences(),
        queryFn: () => NotificationService.getPreferences(),
    });
}

function applyUpdate(prefs: NotificationPreferences, update: NotificationPreferencesUpdate): NotificationPreferences {
    const categories = { ...prefs.categories };
    for (const [key, channels] of Object.entries(update.categories ?? {})) {
        const k = key as keyof typeof categories;
        categories[k] = { ...categories[k], ...channels };
    }
    const news = new Map((update.communities ?? []).map((c) => [c.id, c.news]));
    return {
        categories,
        communities: prefs.communities.map((c) => (news.has(c.id) ? { ...c, news: news.get(c.id)! } : c)),
    };
}

/**
 * Toggles apply instantly and roll back if the server refuses, so a switch
 * never shows a state that was not saved.
 */
export function useUpdateNotificationPreferences() {
    const qc = useQueryClient();
    const key = notificationKeys.preferences();
    return useMutation({
        mutationFn: (update: NotificationPreferencesUpdate) => NotificationService.updatePreferences(update),
        onMutate: async (update) => {
            await qc.cancelQueries({ queryKey: key });
            const previous = qc.getQueryData<NotificationPreferences>(key);
            if (previous) qc.setQueryData(key, applyUpdate(previous, update));
            return { previous };
        },
        onError: (_err, _update, context) => {
            if (context?.previous) qc.setQueryData(key, context.previous);
        },
        onSuccess: (saved) => qc.setQueryData(key, saved),
    });
}
