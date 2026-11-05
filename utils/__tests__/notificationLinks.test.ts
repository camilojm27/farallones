import { notificationHref } from '../notificationLinks';

describe('notificationHref', () => {
    it('opens events, transport and communities without a tab group', () => {
        expect(notificationHref({ type: 'event', id: 1, slug: 'cerro-pance' })).toBe('/event/cerro-pance');
        expect(notificationHref({ type: 'event_transport', id: 1, slug: 'cerro-pance' })).toBe('/event/cerro-pance/transport');
        expect(notificationHref({ type: 'community', id: 2, slug: 'andes' })).toBe('/community/andes');
    });

    it('returns null for unknown or missing resources', () => {
        expect(notificationHref(null)).toBeNull();
        expect(notificationHref({ type: 'payment', id: 1, slug: 'x' })).toBeNull();
        expect(notificationHref({ type: 'event', id: 1, slug: '' })).toBeNull();
    });
});
