jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: { getItem: jest.fn(async () => null), setItem: jest.fn(), removeItem: jest.fn() },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));

import i18n, { initI18n } from '../../i18n';
import { combinePendingReviews, pendingReviewSummary, pendingTotal } from '../pendingReviews';

const review = (join_requests: number, event_registrations: number, member_verifications: number) => ({
    community: { id: 1, slug: 'andes', name: 'Andes' },
    join_requests,
    event_registrations,
    member_verifications,
});

describe('pendingReviewSummary', () => {
    beforeAll(async () => {
        await initI18n();
    });

    it('lists only the non-zero counts with plurals', async () => {
        await i18n.changeLanguage('es');
        expect(pendingReviewSummary(review(2, 1, 1), i18n.t)).toBe('2 solicitudes, 1 inscripción y 1 verificación');
        expect(pendingReviewSummary(review(0, 3, 0), i18n.t)).toBe('3 inscripciones');
        expect(pendingReviewSummary(review(1, 0, 2), i18n.t)).toBe('1 solicitud y 2 verificaciones');
    });

    it('speaks English too', async () => {
        await i18n.changeLanguage('en');
        expect(pendingReviewSummary(review(1, 2, 0), i18n.t)).toBe('1 request and 2 registrations');
        await i18n.changeLanguage('es');
    });

    it('never joins with a middle dot', () => {
        expect(pendingReviewSummary(review(2, 1, 1), i18n.t)).not.toContain('·');
    });
});

describe('pending totals', () => {
    it('adds up one community', () => {
        expect(pendingTotal(review(2, 1, 0))).toBe(3);
    });

    it('combines several communities into one card', () => {
        const combined = combinePendingReviews([review(2, 0, 0), review(0, 1, 3)]);
        expect(combined).toEqual({ join_requests: 2, event_registrations: 1, member_verifications: 3 });
        expect(pendingTotal(combined)).toBe(6);
    });

    it('is zero for nothing', () => {
        expect(pendingTotal(combinePendingReviews([]))).toBe(0);
    });
});
