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

    // FARA-P1.6: codes are normalised so typed and shared codes match.
    it('normalizes codes to trimmed upper-case', () => {
        expect(InviteService.normalizeCode('  abc123 ')).toBe('ABC123');
    });

    it('previews using the normalised code (public, no body)', async () => {
        await InviteService.preview(' abc123 ');
        expect(mockedAxios.get).toHaveBeenCalledWith('/invites/ABC123');
    });

    it('consumes the normalised code', async () => {
        await InviteService.consume('abc123');
        expect(mockedAxios.post).toHaveBeenCalledWith('/invites/ABC123/consume', {});
    });
});
