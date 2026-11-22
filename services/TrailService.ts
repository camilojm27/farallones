import axios from '../utils/axios';
import type { AttendanceMarkPayload, TrailPack } from '../types';

/**
 * FARA-73 — Modo Sendero. The pack carries health data: callers store it
 * with `lib/trail/storage` and never keep it in the React Query cache.
 */
export const TrailService = {
    getPack: async (slug: string): Promise<TrailPack> => {
        const response = await axios.get<{ data: TrailPack }>(`/events/${slug}/trail-pack`);
        return response.data.data;
    },

    uploadAttendance: async (slug: string, marks: AttendanceMarkPayload[]): Promise<AttendanceMarkPayload[]> => {
        const response = await axios.put<{ data: { attendee_id: number; attended: boolean | null; attendance_marked_at: string | null }[] }>(
            `/events/${slug}/attendance`,
            { marks },
        );
        return response.data.data.map((row) => ({ attendee_id: row.attendee_id, attended: row.attended, marked_at: row.attendance_marked_at ?? '' }));
    },
};
