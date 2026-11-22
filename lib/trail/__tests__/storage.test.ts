import { clearAllTrailData, deletePack, loadMarks, loadPack, purgeExpired, readSecureJson, saveMarks, savePack, trailSlugs, writeSecureJson } from '../storage';
import { pendingMarks, syncAllTrails, syncAttendance } from '../sync';
import { TrailService } from '../../../services/TrailService';
import type { TrailPack } from '../../../types';

const mockStore = new Map<string, string>();
jest.mock('../../../utils/secureStore', () => ({
    getItemAsync: jest.fn(async (key: string) => mockStore.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
        // SecureStore refuses big values on some systems; the mockStore must never send one.
        if (new TextEncoder().encode(value).length > 2048) throw new Error('too big');
        mockStore.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => void mockStore.delete(key)),
}));
jest.mock('../../../services/TrailService', () => ({ TrailService: { uploadAttendance: jest.fn(), getPack: jest.fn() } }));
const upload = TrailService.uploadAttendance as jest.Mock;

const hour = 3600_000;
function makePack(slug: string, id: number, deleteAfter: number, people = 3): TrailPack {
    return {
        event: { id, slug, title: 'Amanecer en Pico de Loro', starts_at: '', ends_at: '', timezone: 'America/Bogota' },
        generated_at: new Date().toISOString(),
        delete_after: new Date(deleteAfter).toISOString(),
        attendees: Array.from({ length: people }, (_, i) => ({
            attendee_id: i + 1,
            user_id: i + 1,
            first_name: 'Sebastián',
            last_name: 'Zúñiga',
            phone_number: '3105550100',
            country_code: 'CO',
            blood_type: 'O-',
            allergies: ['Maní', 'Picadura de abeja'],
            health_coverage: null,
            emergency_contact: { name: 'Rosa Ñañez', phone: '3155550200', relationship: 'Mamá' },
            attended: null,
            attendance_marked_at: null,
        })),
    };
}

beforeEach(() => {
    mockStore.clear();
    upload.mockReset();
});

describe('secure JSON', () => {
    it('round-trips values larger than one SecureStore entry, accents included', async () => {
        const pack = makePack('pico', 5, Date.now() + hour, 40);
        await writeSecureJson('trail.test', pack);
        expect(Number(mockStore.get('trail.test.n'))).toBeGreaterThan(1);
        expect(await readSecureJson('trail.test')).toEqual(pack);
    });

    it('drops leftover chunks when a value shrinks', async () => {
        await writeSecureJson('trail.test', makePack('pico', 5, 0, 40));
        await writeSecureJson('trail.test', { small: true });
        expect([...mockStore.keys()].filter((k) => k.startsWith('trail.test.'))).toEqual(['trail.test.0', 'trail.test.n']);
    });
});

describe('the pack on the phone', () => {
    it('is saved, loaded and deleted by hand', async () => {
        await savePack(makePack('pico', 5, Date.now() + hour));
        expect((await loadPack('pico'))?.attendees).toHaveLength(3);
        await deletePack('pico');
        expect(await loadPack('pico')).toBeNull();
        expect(mockStore.size).toBe(0);
    });

    it('is deleted once delete_after passes, keeping marks that did not upload', async () => {
        await savePack(makePack('pico', 5, Date.now() + hour));
        await saveMarks('pico', { 1: { attended: true, markedAt: '2026-11-22T11:00:00.000Z', uploaded: false } });
        await purgeExpired(Date.now() + 2 * hour);
        expect(await loadPack('pico')).toBeNull();
        expect(await readSecureJson('trail.pack.5')).toBeNull();
        expect(await loadMarks('pico')).toHaveProperty('1');

        upload.mockResolvedValue([]);
        expect(await syncAttendance('pico')).toBe('synced');
        // Nothing left to keep for that outing.
        expect(await trailSlugs()).toEqual([]);
        expect(mockStore.size).toBe(0);
    });

    it('is wiped entirely on logout', async () => {
        await savePack(makePack('pico', 5, Date.now() + hour));
        await savePack(makePack('dapa', 6, Date.now() + hour));
        await saveMarks('dapa', { 1: { attended: false, markedAt: 'x', uploaded: false } });
        await clearAllTrailData();
        expect(mockStore.size).toBe(0);
    });
});

describe('the upload queue', () => {
    beforeEach(async () => {
        await savePack(makePack('pico', 5, Date.now() + hour));
    });

    it('uploads pending marks and remembers they are on the server', async () => {
        await saveMarks('pico', {
            1: { attended: true, markedAt: '2026-11-22T11:00:00.000Z', uploaded: false },
            2: { attended: false, markedAt: '2026-11-22T11:00:00.000Z', uploaded: true },
        });
        upload.mockResolvedValue([]);
        expect(await syncAttendance('pico')).toBe('synced');
        expect(upload).toHaveBeenCalledWith('pico', [{ attendee_id: 1, attended: true, marked_at: '2026-11-22T11:00:00.000Z' }]);
        expect(pendingMarks(await loadMarks('pico'))).toEqual([]);
        expect(await syncAttendance('pico')).toBe('synced');
        expect(upload).toHaveBeenCalledTimes(1);
    });

    it('keeps the marks pending without signal', async () => {
        await saveMarks('pico', { 1: { attended: true, markedAt: 'a', uploaded: false } });
        upload.mockRejectedValue(Object.assign(new Error('Network Error'), { response: undefined }));
        expect(await syncAttendance('pico')).toBe('pending');
        expect(pendingMarks(await loadMarks('pico'))).toHaveLength(1);
    });

    it('stops retrying what the server refuses', async () => {
        await saveMarks('pico', { 1: { attended: true, markedAt: 'a', uploaded: false } });
        upload.mockRejectedValue({ response: { status: 422 } });
        expect(await syncAttendance('pico')).toBe('rejected');
    });

    it('a mark changed while uploading stays pending', async () => {
        await saveMarks('pico', { 1: { attended: true, markedAt: 'first', uploaded: false } });
        upload.mockImplementation(async () => {
            await saveMarks('pico', { 1: { attended: false, markedAt: 'second', uploaded: false } });
            return [];
        });
        expect(await syncAttendance('pico')).toBe('pending');
        expect((await loadMarks('pico'))[1]).toEqual({ attended: false, markedAt: 'second', uploaded: false });
    });

    it('shares one request between concurrent syncs', async () => {
        await saveMarks('pico', { 1: { attended: true, markedAt: 'a', uploaded: false } });
        upload.mockResolvedValue([]);
        await Promise.all([syncAttendance('pico'), syncAttendance('pico'), syncAllTrails()]);
        expect(upload).toHaveBeenCalledTimes(1);
    });
});
