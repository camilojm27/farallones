import axios from '../../utils/axios';
import { EventService } from '../EventService';
import type { EventFormPayload } from '../../types';

jest.mock('../../utils/axios', () => ({
    __esModule: true,
    default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));
const client = axios as jest.Mocked<typeof axios>;
const payload: EventFormPayload = {
    title: 'Caminata', mode: 'in_person', starts_at: '2027-01-10T13:00:00Z', ends_at: '2027-01-10T18:00:00Z',
};

beforeEach(() => jest.clearAllMocks());

it('creates a draft inside its community and uses its returned slug for publishing', async () => {
    const draft = { id: 12, slug: 'caminata-2', status: 'draft' };
    client.post.mockResolvedValueOnce({ data: { data: draft } });
    client.post.mockResolvedValueOnce({ data: { data: { ...draft, status: 'published' } } });
    const created = await EventService.create('andes', payload);
    const published = await EventService.publish(created.slug);
    expect(client.post.mock.calls).toEqual([
        ['/communities/andes/events', payload], ['/events/caminata-2/publish'],
    ]);
    expect(published.status).toBe('published');
});

it('sends explicit null when removing an event cover', async () => {
    client.patch.mockResolvedValue({ data: { data: { cover_image_url: null } } });
    const result = await EventService.update('caminata', { cover_key: null });
    expect(client.patch).toHaveBeenCalledWith('/events/caminata', { cover_key: null });
    expect(result.cover_image_url).toBeNull();
});

it('propagates publication and cancellation failures for the screen to report', async () => {
    const error = { response: { status: 422, data: { message: 'Past start time' } } };
    client.post.mockRejectedValue(error);
    await expect(EventService.publish('caminata')).rejects.toBe(error);
    await expect(EventService.cancel('caminata')).rejects.toBe(error);
});

it('deletes by slug and accepts an empty response', async () => {
    client.delete.mockResolvedValue({ status: 204 });
    await expect(EventService.remove('caminata')).resolves.toBeUndefined();
    expect(client.delete).toHaveBeenCalledWith('/events/caminata');
});
