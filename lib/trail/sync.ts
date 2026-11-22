import { TrailService } from '../../services/TrailService';
import { loadMarks, purgeExpired, saveMarks, trailSlugs, type StoredMarks } from './storage';

/**
 * FARA-73 — the roll call uploads when signal returns: when the trail
 * screen opens, when the app comes back to the foreground and when the
 * browser goes back online. The server keeps the newest mark per person, so
 * sending a batch twice is harmless.
 */

export type SyncState = 'synced' | 'pending' | 'rejected';

/** Marks not on the server yet. */
export function pendingMarks(marks: StoredMarks) {
    return Object.entries(marks)
        .filter(([, mark]) => !mark.uploaded)
        .map(([id, mark]) => ({ attendee_id: Number(id), attended: mark.attended, marked_at: mark.markedAt }));
}

const running = new Map<string, Promise<SyncState>>();

async function upload(slug: string): Promise<SyncState> {
    const pending = pendingMarks(await loadMarks(slug));
    if (!pending.length) return 'synced';
    try {
        await TrailService.uploadAttendance(slug, pending);
    } catch (error: unknown) {
        const status = (error as { response?: { status?: number } } | null)?.response?.status;
        // 403/404/422 will not fix themselves by retrying; anything else is the network.
        return status === 403 || status === 404 || status === 422 ? 'rejected' : 'pending';
    }
    // Re-read: a mark changed while uploading stays pending for the next round.
    const latest = await loadMarks(slug);
    for (const sent of pending) {
        const mark = latest[sent.attendee_id];
        if (mark && mark.markedAt === sent.marked_at) latest[sent.attendee_id] = { ...mark, uploaded: true };
    }
    await saveMarks(slug, latest);
    return pendingMarks(latest).length ? 'pending' : 'synced';
}

/** Uploads one outing's pending marks. Concurrent calls share one request. */
export function syncAttendance(slug: string): Promise<SyncState> {
    const current = running.get(slug);
    if (current) return current;
    const next = upload(slug).finally(() => running.delete(slug));
    running.set(slug, next);
    return next;
}

/** Deletes expired packs and uploads whatever is pending, for every outing on the phone. */
export async function syncAllTrails(): Promise<void> {
    await purgeExpired();
    for (const slug of await trailSlugs()) await syncAttendance(slug);
}
