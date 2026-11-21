import { filterEvents, hasLiveRegistration, isOpenToAll, mergeEvents, registrationOutcome, spotsLeft } from '../events';
import type { EventDetail } from '../../types';

function event(overrides: Partial<EventDetail>): EventDetail {
    return {
        id: 1,
        slug: 'e',
        title: 'Evento',
        description: null,
        cover_image_url: null,
        share_url: null,
        community: { id: 10, slug: 'c', name: 'Comunidad' },
        creator_id: 1,
        mode: 'in_person',
        location: { name: null, address: null, lat: null, lng: null },
        virtual_url: null,
        starts_at: '2026-12-01T10:00:00Z',
        ends_at: null,
        timezone: null,
        visibility: 'public_open',
        status: 'published',
        capacity: null,
        attendee_count: 0,
        requires_transport: false,
        has_ended: false,
        ...overrides,
    };
}

describe('events utils', () => {
    it('derives the registration outcome from the refetched registration', () => {
        const reg = (status: NonNullable<EventDetail['registration']>['status'], verification_status: 'approved' | 'pending_verification' | null = 'approved') =>
            ({ id: 1, status, verification_status });
        expect(registrationOutcome(null)).toBeNull();
        expect(registrationOutcome(undefined)).toBeNull();
        expect(registrationOutcome(reg('going'))).toBe('going');
        expect(registrationOutcome(reg('waitlist'))).toBe('waitlist');
        expect(registrationOutcome(reg('pending_approval'))).toBe('pending_approval');
        expect(registrationOutcome(reg('waitlist', 'pending_verification'))).toBe('pending_verification');
        expect(registrationOutcome(reg('not_going'))).toBeNull();
    });


    it('treats only public_open as open to everyone', () => {
        expect(isOpenToAll({ visibility: 'public_open' })).toBe(true);
        expect(isOpenToAll({ visibility: 'public_with_community_membership' })).toBe(false);
        expect(isOpenToAll({ visibility: 'members_only' })).toBe(false);
    });

    it('counts spots left and never goes negative', () => {
        expect(spotsLeft({ capacity: null, attendee_count: 4 })).toBeNull();
        expect(spotsLeft({ capacity: 10, attendee_count: 4 })).toBe(6);
        expect(spotsLeft({ capacity: 10, attendee_count: 12 })).toBe(0);
    });

    it('merges lists without duplicates, ordered by start', () => {
        const a = event({ id: 1, starts_at: '2026-12-03T10:00:00Z' });
        const b = event({ id: 2, starts_at: '2026-12-01T10:00:00Z' });
        expect(mergeEvents([a, b], [a]).map((e) => e.id)).toEqual([2, 1]);
    });

    it('filters by kind and by accent-insensitive search', () => {
        const open = event({ id: 1, title: 'Caminata al Páramo' });
        const mine = event({
            id: 2,
            title: 'Rodada',
            visibility: 'members_only',
            community: { id: 7, slug: 'bici', name: 'Bici Cali' },
        });
        const registered = event({
            id: 3,
            title: 'Yoga',
            visibility: 'members_only',
            registration: { id: 9, status: 'going', verification_status: null },
        });
        const all = [open, mine, registered];
        const base = { filter: 'all' as const, search: '', communityIds: new Set([7]) };

        expect(filterEvents(all, base)).toHaveLength(3);
        expect(filterEvents(all, { ...base, filter: 'open' }).map((e) => e.id)).toEqual([1]);
        expect(filterEvents(all, { ...base, filter: 'communities' }).map((e) => e.id)).toEqual([2]);
        expect(filterEvents(all, { ...base, filter: 'registered' }).map((e) => e.id)).toEqual([3]);
        expect(filterEvents(all, { ...base, search: 'paramo' }).map((e) => e.id)).toEqual([1]);
        expect(filterEvents(all, { ...base, search: 'cali' }).map((e) => e.id)).toEqual([2]);
    });

    it('counts only live registrations as registered', () => {
        const reg = (status: NonNullable<EventDetail['registration']>['status']) =>
            event({ registration: { id: 1, status, verification_status: 'approved' } });
        for (const status of ['going', 'maybe', 'pending_approval', 'waitlist'] as const) {
            expect(hasLiveRegistration(reg(status))).toBe(true);
        }
        for (const status of ['cancelled_by_user', 'not_going', 'rejected'] as const) {
            expect(hasLiveRegistration(reg(status))).toBe(false);
        }
        expect(hasLiveRegistration(event({ registration: null }))).toBe(false);
        expect(hasLiveRegistration(event({}))).toBe(false);
    });

    it('keeps dead registrations out of the registered filter', () => {
        const base = { filter: 'registered' as const, search: '', communityIds: new Set<number>() };
        const withStatus = (id: number, status: NonNullable<EventDetail['registration']>['status']) =>
            event({ id, registration: { id, status, verification_status: 'approved' } });
        const events = [withStatus(1, 'going'), withStatus(2, 'cancelled_by_user'), withStatus(3, 'rejected'), withStatus(4, 'waitlist')];
        expect(filterEvents(events, base).map((e) => e.id)).toEqual([1, 4]);
    });
});
