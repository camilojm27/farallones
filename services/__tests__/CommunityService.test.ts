import axios from '../../utils/axios';
import { CommunityService } from '../CommunityService';

jest.mock('../../utils/axios', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('CommunityService.requestJoin', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedAxios.post.mockResolvedValue({ data: { message: 'ok' } } as any);
    });

    // FARA-P0.1: the backend expects `extra_data`, not `custom_fields`.
    it('posts to the join-requests endpoint with extra_data and a default source', async () => {
        await CommunityService.requestJoin('andes', {
            message: 'hola',
            extra_data: { phone: '300' },
        });

        expect(mockedAxios.post).toHaveBeenCalledTimes(1);
        const [url, body] = mockedAxios.post.mock.calls[0];
        expect(url).toBe('/communities/andes/join-requests');
        expect(body).toEqual({
            message: 'hola',
            extra_data: { phone: '300' },
            source: 'mobile_app',
        });
        // Must never send the old key.
        expect(body).not.toHaveProperty('custom_fields');
    });

    it('defaults extra_data to an empty object when omitted', async () => {
        await CommunityService.requestJoin('andes');

        const [, body] = mockedAxios.post.mock.calls[0];
        expect(body).toEqual({ extra_data: {}, source: 'mobile_app' });
    });
});

it('follows every page of members instead of silently omitting members after page 1', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: { data: [{ user_id: 1 }], meta: { last_page: 2 } } });
    mockedAxios.get.mockResolvedValueOnce({ data: { data: [{ user_id: 2 }], meta: { last_page: 2 } } });
    const members = await CommunityService.listMembers('andes', { status: 'banned' });
    expect(members.map((member) => member.user_id)).toEqual([1, 2]);
    expect(mockedAxios.get).toHaveBeenLastCalledWith('/communities/andes/members', {
        params: { status: 'banned', page: 2, per_page: 100 },
    });
});

it('cancels the current user request and unwraps its new status', async () => {
    mockedAxios.delete.mockResolvedValue({ data: { data: { id: 8, status: 'cancelled' } } });
    expect(await CommunityService.cancelJoinRequest(8)).toEqual({ id: 8, status: 'cancelled' });
    expect(mockedAxios.delete).toHaveBeenCalledWith('/me/join-requests/8');
});

it('removes a community and propagates a permission failure', async () => {
    const error = { response: { status: 403 } };
    mockedAxios.delete.mockRejectedValueOnce(error);
    await expect(CommunityService.remove('andes')).rejects.toBe(error);
    expect(mockedAxios.delete).toHaveBeenCalledWith('/communities/andes');
});
