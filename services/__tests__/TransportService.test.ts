import axios from '../../utils/axios';
import { TransportService } from '../TransportService';

jest.mock('../../utils/axios', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('TransportService seat actions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockedAxios.post.mockResolvedValue({ data: { data: {} } } as any);
        mockedAxios.delete.mockResolvedValue({ data: null } as any);
    });

    // FARA-P0.4: drivers confirm a requested seat.
    it('approveSeat hits the approve sub-resource', async () => {
        await TransportService.approveSeat('summit', 7, 42);

        expect(mockedAxios.post).toHaveBeenCalledWith(
            '/events/summit/vehicles/7/seats/42/approve',
        );
    });

    it('cancelSeat (also used to reject) deletes the seat', async () => {
        await TransportService.cancelSeat('summit', 7, 42);

        expect(mockedAxios.delete).toHaveBeenCalledWith(
            '/events/summit/vehicles/7/seats/42',
        );
    });

    it('takeSeat posts to the seats collection', async () => {
        await TransportService.takeSeat('summit', 7);

        expect(mockedAxios.post).toHaveBeenCalledWith('/events/summit/vehicles/7/seats');
    });
});
