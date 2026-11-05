import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
    notificationKeys,
    useMarkAllNotificationsRead,
    useMarkNotificationRead,
    useNotificationInbox,
    useUpdateNotificationPreferences,
} from '../useNotifications';
import { NotificationService } from '../../services/NotificationService';
import type { AppNotification } from '../../types';

jest.mock('../../utils/axios', () => ({ __esModule: true, default: {} }));
jest.mock('../../services/NotificationService', () => ({
    NotificationService: { list: jest.fn(), markRead: jest.fn(), markAllRead: jest.fn(), updatePreferences: jest.fn() },
}));

const n = (id: string, created_at: string, read_at: string | null = null): AppNotification => ({
    id, type: 'event.cancelled', version: 1, resource: null, title: 't', body: 'b', read_at, created_at,
});

function setup() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    return { client, wrapper };
}

beforeEach(() => jest.clearAllMocks());

it('loading the inbox also refreshes the bell counter', async () => {
    const { client, wrapper } = setup();
    (NotificationService.list as jest.Mock).mockResolvedValue({ data: [n('a', '2026-11-02')], meta: { next_cursor: null, unread_count: 4 } });
    const { result } = await renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(client.getQueryData(notificationKeys.unreadCount())).toBe(4);
    client.clear();
});

it('marking one read updates the row and the counter from the server', async () => {
    const { client, wrapper } = setup();
    client.setQueryData(notificationKeys.inbox(), {
        pageParams: [null],
        pages: [{ data: [n('a', '2026-11-02'), n('b', '2026-11-01')], meta: { next_cursor: null, unread_count: 2 } }],
    });
    (NotificationService.markRead as jest.Mock).mockResolvedValue({ notification: n('a', '2026-11-02', '2026-11-05'), unreadCount: 1 });
    const { result } = await renderHook(() => useMarkNotificationRead(), { wrapper });
    await act(async () => { await result.current.mutateAsync('a'); });
    const data: any = client.getQueryData(notificationKeys.inbox());
    expect(data.pages[0].data.map((x: AppNotification) => x.read_at)).toEqual(['2026-11-05', null]);
    expect(client.getQueryData(notificationKeys.unreadCount())).toBe(1);
    client.clear();
});

it('mark all read leaves notifications newer than up_to_id unread', async () => {
    const { client, wrapper } = setup();
    client.setQueryData(notificationKeys.inbox(), {
        pageParams: [null],
        pages: [{ data: [n('new', '2026-11-03T00:00:00Z'), n('old', '2026-11-01T00:00:00Z')], meta: { next_cursor: null, unread_count: 2 } }],
    });
    (NotificationService.markAllRead as jest.Mock).mockResolvedValue(1);
    const { result } = await renderHook(() => useMarkAllNotificationsRead(), { wrapper });
    await act(async () => { await result.current.mutateAsync('old'); });
    const rows: AppNotification[] = (client.getQueryData(notificationKeys.inbox()) as any).pages[0].data;
    expect(rows.find((x) => x.id === 'new')?.read_at).toBeNull();
    expect(rows.find((x) => x.id === 'old')?.read_at).not.toBeNull();
    expect(client.getQueryData(notificationKeys.unreadCount())).toBe(1);
    client.clear();
});

const prefs = {
    categories: {
        requests: { push: true }, reminders: { push: true }, transport: { push: true },
        event_changes: { push: true, email: true }, community_news: { push: true },
    },
    communities: [{ id: 1, slug: 'andes', name: 'Andes', news: false }],
};

it('a failed preference save rolls the toggle back', async () => {
    const { client, wrapper } = setup();
    client.setQueryData(notificationKeys.preferences(), prefs);
    let reject!: (e: Error) => void;
    (NotificationService.updatePreferences as jest.Mock).mockReturnValue(new Promise((_, r) => { reject = r; }));
    const { result } = await renderHook(() => useUpdateNotificationPreferences(), { wrapper });

    let pending!: Promise<unknown>;
    await act(async () => { pending = result.current.mutateAsync({ communities: [{ id: 1, news: true }] }).catch(() => undefined); });
    expect((client.getQueryData(notificationKeys.preferences()) as any).communities[0].news).toBe(true);

    await act(async () => { reject(new Error('422')); await pending; });
    expect((client.getQueryData(notificationKeys.preferences()) as any).communities[0].news).toBe(false);
    client.clear();
});

it('a successful save stores what the server returned', async () => {
    const { client, wrapper } = setup();
    client.setQueryData(notificationKeys.preferences(), prefs);
    const saved = { ...prefs, categories: { ...prefs.categories, reminders: { push: false } } };
    (NotificationService.updatePreferences as jest.Mock).mockResolvedValue(saved);
    const { result } = await renderHook(() => useUpdateNotificationPreferences(), { wrapper });
    await act(async () => { await result.current.mutateAsync({ categories: { reminders: { push: false } } }); });
    expect(client.getQueryData(notificationKeys.preferences())).toEqual(saved);
    client.clear();
});
