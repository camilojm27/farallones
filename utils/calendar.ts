import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import type { EventDetail } from '../types';

/**
 * Opens the system's "new calendar event" form pre-filled with the outing.
 * The person saves it themselves, so no calendar permission is requested.
 * Resolves false when the form could not be shown.
 */
export async function addEventToCalendar(
    event: Pick<EventDetail, 'title' | 'starts_at' | 'ends_at' | 'location' | 'description' | 'timezone'>,
): Promise<boolean> {
    try {
        await createEventInCalendarAsync({
            title: event.title,
            startDate: new Date(event.starts_at),
            endDate: new Date(event.ends_at ?? event.starts_at),
            location: [event.location?.name, event.location?.address].filter(Boolean).join(', ') || undefined,
            notes: event.description ?? undefined,
            timeZone: event.timezone ?? undefined,
        });
        return true;
    } catch {
        return false;
    }
}
