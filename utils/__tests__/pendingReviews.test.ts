jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: { getItem: jest.fn(async () => null), setItem: jest.fn(), removeItem: jest.fn() },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));

import i18n, { initI18n } from '../../i18n';
import { pendingReviewSummary } from '../pendingReviews';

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
        expect(pendingReviewSummary(review(2, 1, 1), i18n.t)).toBe('2 solicitudes · 1 inscripción · 1 verificación');
        expect(pendingReviewSummary(review(0, 3, 0), i18n.t)).toBe('3 inscripciones');
        expect(pendingReviewSummary(review(1, 0, 2), i18n.t)).toBe('1 solicitud · 2 verificaciones');
    });

    it('speaks English too', async () => {
        await i18n.changeLanguage('en');
        expect(pendingReviewSummary(review(1, 2, 0), i18n.t)).toBe('1 request · 2 registrations');
        await i18n.changeLanguage('es');
    });
});
