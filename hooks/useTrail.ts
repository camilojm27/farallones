import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useMutation, useQuery } from '@tanstack/react-query';
import { getAvailability, type Availability } from '../lib/ai';
import { deletePack, loadMarks, loadPack, saveMarks, savePack, type StoredMarks } from '../lib/trail/storage';
import { pendingMarks, syncAllTrails, syncAttendance, type SyncState } from '../lib/trail/sync';
import { TrailService } from '../services/TrailService';
import type { TrailPack } from '../types';

/** Whether this phone (or this Chrome) has the local model. Same key as AI diagnostics. */
export function useAiAvailability() {
    return useQuery<Availability>({ queryKey: ['ai', 'availability'], queryFn: getAvailability, staleTime: 60_000 });
}

/** Server marks newer than the phone's (another organizer's roll call) are taken as uploaded. */
function mergeServerMarks(pack: TrailPack, marks: StoredMarks): StoredMarks {
    const merged = { ...marks };
    for (const attendee of pack.attendees) {
        if (attendee.attendance_marked_at === null) continue;
        const local = merged[attendee.attendee_id];
        if (!local || Date.parse(local.markedAt) < Date.parse(attendee.attendance_marked_at)) {
            merged[attendee.attendee_id] = { attended: attendee.attended, markedAt: attendee.attendance_marked_at, uploaded: true };
        }
    }
    return merged;
}

/** Calls `run` when the app returns to the foreground, and on web when the browser goes back online. */
export function useOnReconnect(run: () => void) {
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') run();
        });
        const online = () => run();
        if (Platform.OS === 'web' && typeof window !== 'undefined') window.addEventListener('online', online);
        return () => {
            subscription.remove();
            if (Platform.OS === 'web' && typeof window !== 'undefined') window.removeEventListener('online', online);
        };
    }, [run]);
}

/** App-wide: expired packs are deleted and pending roll calls upload when signal returns. */
export function useTrailBackgroundSync(enabled: boolean) {
    const run = useCallback(() => {
        if (enabled) void syncAllTrails().catch(() => {});
    }, [enabled]);
    useEffect(run, [run]);
    useOnReconnect(run);
}

/**
 * FARA-73 — the trail pack and roll call of one outing, read from the
 * phone. The pack never goes through the React Query cache: the download
 * mutation writes it to secure storage and this hook reads it back.
 */
export function useTrailMode(slug: string | undefined) {
    const [pack, setPack] = useState<TrailPack | null | undefined>(undefined);
    const [marks, setMarks] = useState<StoredMarks>({});
    const [sync, setSync] = useState<SyncState>('synced');

    const reload = useCallback(async () => {
        if (!slug) return;
        const [storedPack, storedMarks] = await Promise.all([loadPack(slug), loadMarks(slug)]);
        setPack(storedPack);
        setMarks(storedMarks);
        setSync(pendingMarks(storedMarks).length ? 'pending' : 'synced');
    }, [slug]);

    const upload = useCallback(async () => {
        if (!slug) return;
        const state = await syncAttendance(slug);
        setSync(state);
        setMarks(await loadMarks(slug));
    }, [slug]);

    useEffect(() => {
        void reload().then(upload);
    }, [reload, upload]);
    useOnReconnect(useCallback(() => void upload(), [upload]));

    const download = useMutation({
        mutationFn: async () => {
            const fresh = await TrailService.getPack(slug!);
            await savePack(fresh);
            await saveMarks(slug!, mergeServerMarks(fresh, await loadMarks(slug!)));
            // Only a count leaves this function: the pack stays out of the query cache.
            return fresh.attendees.length;
        },
        onSuccess: () => void reload().then(upload),
    });

    /** Saves marks taken now and tries to upload them. */
    const mark = useCallback(
        async (changes: Record<number, boolean | null>) => {
            if (!slug) return;
            const markedAt = new Date().toISOString();
            const next = { ...(await loadMarks(slug)) };
            for (const [id, attended] of Object.entries(changes)) {
                next[Number(id)] = { attended, markedAt, uploaded: false };
            }
            await saveMarks(slug, next);
            setMarks(next);
            setSync('pending');
            await upload();
        },
        [slug, upload],
    );

    const remove = useCallback(async () => {
        if (!slug) return;
        await deletePack(slug);
        await reload();
    }, [slug, reload]);

    const attended = (attendeeId: number): boolean | null => marks[attendeeId]?.attended ?? null;

    return { pack, marks, attended, sync, download, mark, remove, upload };
}
