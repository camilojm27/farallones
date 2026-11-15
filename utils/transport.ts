import type { EventVehicleOffer } from '../types';

/** Missing points share a group; whitespace never creates a second meeting point. */
export function groupOffers(offers: EventVehicleOffer[]) {
    const groups = new Map<string, EventVehicleOffer[]>();
    for (const offer of offers) {
        const point = offer.pickup_location?.trim() || '';
        groups.set(point, [...(groups.get(point) ?? []), offer]);
    }
    return Array.from(groups, ([point, rows]) => ({ point, offers: rows }));
}

/** Prefer a confirmed ride, then a pending request, then a cancelled/declined request. */
export function transportSituation(offers: EventVehicleOffer[]) {
    const mine = offers.filter((offer) => offer.is_mine && offer.is_active);
    if (mine.length) return {
        kind: 'driver' as const,
        passengers: mine.reduce((sum, offer) => sum + offer.seats_confirmed, 0),
        available: mine.reduce((sum, offer) => sum + offer.seats_available, 0),
    };
    for (const status of ['confirmed', 'requested', 'cancelled'] as const) {
        const offer = offers.find((row) => !row.is_mine && row.my_seat?.status === status);
        if (offer) return { kind: status, offer };
    }
    return { kind: 'none' as const };
}

/** Count each driver once, including a driver who offers several vehicles. */
export function transportCount(offers: EventVehicleOffer[]) {
    const active = offers.filter((offer) => offer.is_active);
    const drivers = new Set(active.map((offer) => offer.driver.id ?? `offer:${offer.id}`));
    return drivers.size + active.reduce((sum, offer) => sum + offer.seats_confirmed, 0);
}

export function editableTime(iso?: string | null): string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Combine the outing's local calendar day and the entered local time. */
export function buildPickupTime(time: string, startsAt: string | null): string | null | false {
    if (!time.trim()) return null;
    const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
    const date = new Date(startsAt ?? '');
    if (!match || Number.isNaN(date.getTime()) || +match[1] > 23 || +match[2] > 59) return false;
    date.setHours(+match[1], +match[2], 0, 0);
    return date.toISOString();
}

/** Ends a sentence once: Spanish clock times already end in a period ("4:45 a.m."). */
export function closeSentence(text: string): string {
    return text.endsWith('.') ? text : `${text}.`;
}
