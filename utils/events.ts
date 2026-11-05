import type { EventDetail } from '../types';

/** The quick filters on the Events tab. */
export type EventFilter = 'all' | 'open' | 'communities' | 'registered';

/**
 * An event anyone can register for, member of its community or not. The
 * backend's `public_open` visibility; the other two require membership.
 */
export function isOpenToAll(event: Pick<EventDetail, 'visibility'>): boolean {
    return event.visibility === 'public_open';
}

/** Spots still free, or null when the event has no capacity limit. */
export function spotsLeft(event: Pick<EventDetail, 'capacity' | 'attendee_count'>): number | null {
    if (!event.capacity) return null;
    return Math.max(event.capacity - event.attendee_count, 0);
}

/**
 * Joins several event lists (the feed's upcoming events and the public
 * discovery list overlap), keeping one copy of each and ordering by start.
 */
export function mergeEvents(...lists: EventDetail[][]): EventDetail[] {
    const byId = new Map<number, EventDetail>();
    for (const list of lists) {
        for (const event of list) {
            if (!byId.has(event.id)) byId.set(event.id, event);
        }
    }
    return [...byId.values()].sort(
        (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
    );
}

/** Lowercase without accents, so "caminata" finds "Caminata" and "páramo" finds "paramo". */
function fold(text: string): string {
    return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export interface EventQuery {
    filter: EventFilter;
    search: string;
    /** Ids of the communities the viewer belongs to. */
    communityIds: ReadonlySet<number>;
}

/** Applies a quick filter and a free-text search over title, place and community. */
export function filterEvents(events: EventDetail[], { filter, search, communityIds }: EventQuery): EventDetail[] {
    const needle = fold(search.trim());
    return events.filter((event) => {
        if (filter === 'open' && !isOpenToAll(event)) return false;
        if (filter === 'communities' && !(event.community && communityIds.has(event.community.id))) return false;
        if (filter === 'registered' && !event.registration) return false;
        if (!needle) return true;
        const haystack = [event.title, event.location?.name, event.community?.name]
            .filter(Boolean)
            .join(' ');
        return fold(haystack).includes(needle);
    });
}
