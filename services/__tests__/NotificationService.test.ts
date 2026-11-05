import axios from '../../utils/axios';
import { NotificationService } from '../NotificationService';

jest.mock('../../utils/axios', () => ({
    __esModule: true,
    default: { get: jest.fn(), patch: jest.fn() },
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;
const page = { data: [], meta: { next_cursor: null, unread_count: 3 } };

describe('NotificationService', () => {
    beforeEach(() => jest.clearAllMocks());

    it('lists a page with cursor and unread filter', async () => {
        mockedAxios.get.mockResolvedValue({ data: page } as any);
        await NotificationService.list({ cursor: 'abc', unreadOnly: true, perPage: 10 });
        expect(mockedAxios.get).toHaveBeenCalledWith('/me/notifications', {
            params: { per_page: 10, cursor: 'abc', filter: 'unread' },
        });
    });

    it('unreadCount asks for the smallest unread page and returns the counter', async () => {
        mockedAxios.get.mockResolvedValue({ data: page } as any);
        await expect(NotificationService.unreadCount()).resolves.toBe(3);
        expect(mockedAxios.get).toHaveBeenCalledWith('/me/notifications', {
            params: { per_page: 1, filter: 'unread' },
        });
    });

    it('markRead returns the notification and the new counter', async () => {
        mockedAxios.patch.mockResolvedValue({ data: { data: { id: 'n1' }, meta: { unread_count: 2 } } } as any);
        await expect(NotificationService.markRead('n1')).resolves.toEqual({
            notification: { id: 'n1' },
            unreadCount: 2,
        });
        expect(mockedAxios.patch).toHaveBeenCalledWith('/me/notifications/n1/read');
    });

    it('markAllRead sends up_to only when given', async () => {
        mockedAxios.patch.mockResolvedValue({ data: { meta: { unread_count: 0 } } } as any);
        await NotificationService.markAllRead('2026-11-05T10:00:00Z');
        expect(mockedAxios.patch).toHaveBeenCalledWith('/me/notifications/read-all', { up_to: '2026-11-05T10:00:00Z' });
        await NotificationService.markAllRead();
        expect(mockedAxios.patch).toHaveBeenLastCalledWith('/me/notifications/read-all', {});
    });
});
