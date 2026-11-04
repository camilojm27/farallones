import axios from '../../utils/axios';
import { InviteService } from '../InviteService';

jest.mock('../../utils/axios', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('InviteService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedAxios.get.mockResolvedValue({ data: { data: {} } } as any);
        mockedAxios.post.mockResolvedValue({ data: { data: {} } } as any);
    });

    // Codes are case-sensitive on the server, so only whitespace is trimmed.
    it('trims codes without changing their case', () => {
        expect(InviteService.normalizeCode('  aBc123 ')).toBe('aBc123');
    });

    it('previews using the normalised code (public, no body)', async () => {
        await InviteService.preview(' aBc123 ');
        expect(mockedAxios.get).toHaveBeenCalledWith('/invites/aBc123');
    });

    it('consumes the normalised code', async () => {
        await InviteService.consume('aBc123');
        expect(mockedAxios.post).toHaveBeenCalledWith('/invites/aBc123/consume', {});
    });
});
