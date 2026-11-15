import type { TFunction } from 'i18next';

import i18n, { initI18n } from '../../i18n';
import type { EventDetail } from '../../types';
import { calendarDayDiff, dayWord, homeHeadline, nextPlan } from '../homeHeadline';

// babel-jest hoists these above the imports.
jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: { getItem: jest.fn(async () => null), setItem: jest.fn(), removeItem: jest.fn() },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));

/** Wednesday 18 November 2026, 9:00 in the device's zone. */
const NOW = new Date(2026, 10, 18, 9, 0);
const at = (days: number, hour = 7, minute = 0) =>
    new Date(2026, 10, 18 + days, hour, minute).toISOString();

type Reg = NonNullable<EventDetail['registration']>;

function event(overrides: Partial<EventDetail> = {}): EventDetail {
    return {
        id: 1,
        slug: 'e',
        title: 'Amanecer en Pico de Loro',
        description: null,
        cover_image_url: null,
        share_url: null,
        community: { id: 10, slug: 'cv', name: 'Caminantes del Valle' },
        creator_id: 99,
        mode: 'in_person',
        location: { name: 'Pance', address: null, lat: null, lng: null },
        virtual_url: null,
        starts_at: at(3),
        ends_at: null,
        timezone: null,
        visibility: 'public_open',
        status: 'published',
        capacity: 25,
        attendee_count: 18,
        requires_transport: false,
        has_ended: false,
        viewer: { is_creator: false, can_edit: false, can_register: true },
        registration: { id: 1, status: 'going', verification_status: null } as Reg,
        ...overrides,
    };
}

let es: TFunction;
let en: TFunction;

beforeAll(async () => {
    await initI18n();
    es = i18n.getFixedT('es');
    en = i18n.getFixedT('en');
});

describe('calendarDayDiff', () => {
    it('counts calendar days, not 24-hour spans', () => {
        expect(calendarDayDiff(new Date(2026, 10, 18, 23, 30), new Date(2026, 10, 19, 0, 30))).toBe(1);
        expect(calendarDayDiff(new Date(2026, 10, 18, 0, 5), new Date(2026, 10, 18, 23, 55))).toBe(0);
        expect(calendarDayDiff(NOW, new Date(2026, 11, 1))).toBe(13);
    });
});

describe('dayWord', () => {
    it('says today, tomorrow, the weekday within a week, then the date', () => {
        expect(dayWord(at(0, 18), NOW, es, 'es')).toBe('Hoy');
        expect(dayWord(at(1), NOW, es, 'es')).toBe('Mañana');
        expect(dayWord(at(3), NOW, es, 'es')).toBe('Sábado');
        expect(dayWord(at(6), NOW, es, 'es')).toBe('Martes');
        expect(dayWord(at(7), NOW, es, 'es')).toBe('25 de noviembre');
    });

    it('speaks English too', () => {
        expect(dayWord(at(0, 18), NOW, en, 'en')).toBe('Today');
        expect(dayWord(at(1), NOW, en, 'en')).toBe('Tomorrow');
        expect(dayWord(at(3), NOW, en, 'en')).toBe('Saturday');
        expect(dayWord(at(7), NOW, en, 'en')).toBe('November 25');
    });
});

describe('homeHeadline', () => {
    it('counts the days to the next outing', () => {
        expect(homeHeadline([event()], NOW, es, 'es')).toMatchObject({
            word: 'Sábado',
            sentence: 'Faltan 3 días para tu próxima salida.',
        });
        expect(homeHeadline([event()], NOW, en, 'en').sentence).toBe('3 days until your next outing.');
    });

    it('gives the time when the outing is today or tomorrow', () => {
        expect(homeHeadline([event({ starts_at: at(0, 17, 30) })], NOW, es, 'es').sentence).toMatch(
            /^Tu salida es hoy a las 5:30/,
        );
        expect(homeHeadline([event({ starts_at: at(1, 5, 30) })], NOW, en, 'en').sentence).toMatch(
            /^Your outing is tomorrow at 5:30/,
        );
    });

    it('speaks to organizers about their own event', () => {
        const own = event({ registration: null, viewer: { is_creator: true, can_edit: true, can_register: false } });
        expect(homeHeadline([own], NOW, es, 'es').sentence).toBe('Organizas Amanecer en Pico de Loro. Van 18 de 25.');
        expect(homeHeadline([{ ...own, capacity: null }], NOW, en, 'en').sentence).toBe(
            "You're organizing Amanecer en Pico de Loro. 18 going.",
        );
    });

    it('recognizes the creator by id when the viewer flag is missing', () => {
        const own = event({ registration: null, viewer: undefined, creator_id: 7 });
        expect(homeHeadline([own], NOW, es, 'es', 7).plan?.organizer).toBe(true);
    });

    it('has no plans when nothing qualifies', () => {
        expect(homeHeadline([], NOW, es, 'es')).toEqual({
            word: 'Sin planes',
            sentence: 'Explora las salidas abiertas o crea la tuya.',
            plan: null,
        });
        expect(homeHeadline([], NOW, en, 'en').word).toBe('No plans yet');
    });
});

describe('nextPlan', () => {
    it('picks the soonest of attending and organizing', () => {
        const attending = event({ id: 1, starts_at: at(5) });
        const organizing = event({
            id: 2,
            starts_at: at(2),
            registration: null,
            viewer: { is_creator: true, can_edit: true, can_register: false },
        });
        expect(nextPlan([attending, organizing], NOW)).toEqual({ event: organizing, organizer: true });
    });

    it('ignores events without a live registration, ended ones and past days', () => {
        const notRegistered = event({ id: 1, registration: null });
        const cancelledReg = event({ id: 2, registration: { id: 2, status: 'cancelled_by_user', verification_status: null } as Reg });
        const ended = event({ id: 3, has_ended: true });
        const yesterday = event({ id: 4, starts_at: at(-1) });
        expect(nextPlan([notRegistered, cancelledReg, ended, yesterday], NOW)).toBeNull();
    });

    it('keeps an outing from earlier today', () => {
        expect(nextPlan([event({ starts_at: at(0, 6) })], NOW)?.event.id).toBe(1);
    });
});
