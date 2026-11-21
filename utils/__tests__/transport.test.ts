import { buildPickupTime, editableTime, groupOffers, transportCount, transportSituation } from '../transport';
import type { EventVehicleOffer } from '../../types';

const offer = (id: number, changes: Partial<EventVehicleOffer> = {}): EventVehicleOffer => ({
    id, event_id: 1, seats_offered: 3, seats_occupied: 0, seats_confirmed: 0,
    seats_available: 3, is_full: false, pickup_location: null, pickup_time: null,
    notes: null, requires_approval: false, is_active: true, is_mine: false,
    driver: { id, first_name: 'Ana' }, my_seat: null, ...changes,
});

describe('transport coordination', () => {
    it('groups unspecified and trimmed meeting points without losing full offers', () => {
        const rows = [offer(1), offer(2, { pickup_location: ' ' }), offer(3, { pickup_location: ' Pance ', is_full: true }), offer(4, { pickup_location: 'Pance' })];
        expect(groupOffers(rows).map((group) => [group.point, group.offers.map((row) => row.id)])).toEqual([['', [1, 2]], ['Pance', [3, 4]]]);
    });
    it('keeps cancelled requests below confirmed and pending rides', () => {
        const cancelled = offer(1, { my_seat: { id: 1, status: 'cancelled' } });
        const pending = offer(2, { my_seat: { id: 2, status: 'requested' } });
        const confirmed = offer(3, { my_seat: { id: 3, status: 'confirmed' } });
        expect(transportSituation([])).toEqual({ kind: 'none' });
        expect(transportSituation([cancelled]).kind).toBe('cancelled');
        expect(transportSituation([cancelled, pending]).kind).toBe('requested');
        expect(transportSituation([cancelled, pending, confirmed])).toEqual({ kind: 'confirmed', offer: confirmed });
    });
    it('sums a driver’s offers but counts the driver only once in the group', () => {
        const rows = [offer(1, { is_mine: true, seats_confirmed: 2, seats_available: 1 }), offer(2, { is_mine: true, driver: { id: 1, first_name: 'Ana' }, seats_confirmed: 1, seats_available: 2 })];
        expect(transportSituation(rows)).toEqual({ kind: 'driver', passengers: 3, available: 3 });
        expect(transportCount([...rows, offer(3, { is_active: false })])).toBe(4);
    });
    it('validates hours and preserves local calendar day when editing', () => {
        const day = new Date(2026, 10, 14, 7).toISOString();
        const pickup = buildPickupTime('04:45', day);
        expect(pickup).toBe(new Date(2026, 10, 14, 4, 45).toISOString());
        expect(editableTime(pickup || null)).toBe('04:45');
        expect(buildPickupTime('', day)).toBeNull();
        for (const invalid of ['25:00', '06:60', 'no']) expect(buildPickupTime(invalid, day)).toBe(false);
        expect(buildPickupTime('06:30', null)).toBe(false);
    });
});
