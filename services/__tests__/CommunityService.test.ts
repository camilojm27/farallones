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
