import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { NotificationService } from '../services/NotificationService';
import type { AppNotification, NotificationPage } from '../types';

export const notificationKeys = {
    all: ['notifications'] as const,
    inbox: () => [...notificationKeys.all, 'inbox'] as const,
    unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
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
        mutationFn: (upTo?: string) => NotificationService.markAllRead(upTo),
        onSuccess: (unreadCount, upTo) => {
            const readAt = new Date().toISOString();
            qc.setQueryData<InboxData>(notificationKeys.inbox(), (data) =>
                patchInbox(data, (n) =>
                    n.read_at || (upTo && n.created_at > upTo) ? n : { ...n, read_at: readAt },
                ),
            );
            qc.setQueryData(notificationKeys.unreadCount(), unreadCount);
        },
    });
}
