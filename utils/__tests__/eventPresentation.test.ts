import type { TFunction } from 'i18next';

import i18n, { initI18n } from '../../i18n';
import type { EventDetail, RegistrationRequirement } from '../../types';
import {
    attendeeSample,
    eventRowSentence,
    formatStampDate,
    formatWeekdayClock,
    mapsUrl,
    peopleCount,
    posterLine,
    satisfiedRows,
    stampKindFor,
    ticketBarContent,
} from '../eventPresentation';

// babel-jest hoists these above the imports.
jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: { getItem: jest.fn(async () => null), setItem: jest.fn(), removeItem: jest.fn() },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));

function event(overrides: Partial<EventDetail> = {}): EventDetail {
    return {
        id: 1,
        slug: 'e',
        title: 'Rodada a La Cumbre',
        description: null,
        cover_image_url: null,
        share_url: null,
        community: { id: 10, slug: 'moteros', name: 'Moteros del Pacífico' },
        creator_id: 1,
        mode: 'in_person',
        location: { name: 'Parqueadero de Pance', address: null, lat: null, lng: null },
        virtual_url: null,
        starts_at: new Date(2026, 11, 6, 7, 0).toISOString(),
        ends_at: null,
        timezone: null,
        visibility: 'public_open',
        status: 'published',
        capacity: 20,
        attendee_count: 16,
        requires_transport: false,
        has_ended: false,
        allow_waitlist: false,
        viewer: { is_creator: false, can_edit: false, can_register: true },
        registration: null,
        ...overrides,
    };
}

type Reg = NonNullable<EventDetail['registration']>;
const reg = (status: Reg['status'], verification_status: Reg['verification_status'] = null): Reg => ({
    id: 9,
    status,
    verification_status,
});

let es: TFunction;
let en: TFunction;

beforeAll(async () => {
    await initI18n();
    es = i18n.getFixedT('es');
    en = i18n.getFixedT('en');
});

describe('eventRowSentence', () => {
    it('names the community, then the spots left', () => {
        expect(eventRowSentence(event({ attendee_count: 16 }), es)).toBe('Moteros del Pacífico. Quedan 4 cupos.');
        expect(eventRowSentence(event({ attendee_count: 19 }), en)).toBe('Moteros del Pacífico. 1 spot left.');
    });

    it('says when the event is full', () => {
        expect(eventRowSentence(event({ attendee_count: 20 }), es)).toBe('Moteros del Pacífico. Lleno.');
        expect(eventRowSentence(event({ attendee_count: 20 }), en)).toBe('Moteros del Pacífico. Full.');
    });

    it('puts the viewer’s own state first', () => {
        expect(eventRowSentence(event({ registration: reg('going') }), es)).toBe('Moteros del Pacífico. Estás inscrito.');
        expect(eventRowSentence(event({ registration: reg('waitlist') }), en)).toBe('Moteros del Pacífico. On the waitlist.');
        expect(eventRowSentence(event({ registration: reg('going', 'pending_verification') }), es)).toBe(
            'Moteros del Pacífico. Tu inscripción está por aprobar.',
        );
    });

    it('says members only when the viewer cannot sign up', () => {
        const members = event({
            visibility: 'members_only',
            viewer: { is_creator: false, can_edit: false, can_register: false },
        });
        expect(eventRowSentence(members, es)).toBe('Moteros del Pacífico. Solo miembros.');
        expect(eventRowSentence(members, en)).toBe('Moteros del Pacífico. Members only.');
    });

    it('counts people when there is no limit', () => {
        expect(eventRowSentence(event({ capacity: null, attendee_count: 12 }), es)).toBe('Moteros del Pacífico. Van 12 personas.');
        expect(eventRowSentence(event({ capacity: null, attendee_count: 1 }), en)).toBe('Moteros del Pacífico. 1 person going.');
        expect(eventRowSentence(event({ capacity: null, attendee_count: 0 }), es)).toBe('Moteros del Pacífico. Aún no se inscribe nadie.');
    });

    it('never joins facts with a middle dot', () => {
        expect(eventRowSentence(event(), es)).not.toContain('·');
    });

    it('works without a community', () => {
        expect(eventRowSentence(event({ community: undefined as never }), en)).toBe('4 spots left.');
    });
});

describe('attendeeSample', () => {
    it('shows two first names and the rest', () => {
        expect(attendeeSample(['Ana Q.', 'Julián R.', 'Marta S.'], 16, es)).toBe('Ana, Julián y 14 más');
        expect(attendeeSample(['Ana Quintero', 'Julián Ríos'], 16, en)).toBe('Ana, Julián and 14 more');
    });

    it('joins two names when they are everyone', () => {
        expect(attendeeSample(['Ana Q.', 'Julián R.'], 2, es)).toBe('Ana y Julián');
        expect(attendeeSample(['Ana Q.', 'Julián R.'], 2, en)).toBe('Ana and Julián');
    });

    it('shows a single name alone', () => {
        expect(attendeeSample(['Ana Q.'], 1, es)).toBe('Ana');
    });

    it('skips missing names and says nothing without any', () => {
        expect(attendeeSample([null, 'Julián R.'], 5, es)).toBe('Julián y 4 más');
        expect(attendeeSample([], 10, es)).toBe('');
    });
});

describe('peopleCount', () => {
    it('reads with and without capacity', () => {
        expect(peopleCount({ attendee_count: 16, capacity: 20 }, es)).toBe('Van 16 de 20');
        expect(peopleCount({ attendee_count: 16, capacity: null }, es)).toBe('Van 16');
        expect(peopleCount({ attendee_count: 16, capacity: 20 }, en)).toBe('16 of 20 going');
    });
});

describe('ticketBarContent', () => {
    it('offers to attend with the spots left', () => {
        expect(ticketBarContent(event(), false, es)).toEqual({
            title: 'Quedan 4 cupos',
            subtitle: 'No necesitas ser miembro',
            action: 'attend',
            actionLabel: 'Asistir',
        });
        expect(ticketBarContent(event({ visibility: 'public_with_community_membership' }), false, en)?.subtitle).toBe(
            'Moteros del Pacífico',
        );
    });

    it('tells a non-member their join request is on its way instead of offering to join again', () => {
        const membersOnly = event({ viewer: { is_creator: false, can_edit: false, can_register: false } });
        expect(ticketBarContent(membersOnly, false, es)?.action).toBe('join');
        expect(ticketBarContent(membersOnly, false, es, true)).toEqual({
            title: 'Solicitud enviada',
            subtitle: 'Te avisamos cuando te acepten en la comunidad; después podrás inscribirte.',
            action: null,
        });
    });

    it('says how many people are already waiting', () => {
        expect(ticketBarContent(event({ allow_waitlist: true, waitlist_count: 3 }), true, es)?.subtitle).toBe(
            'Hay 3 personas en la lista.',
        );
        expect(ticketBarContent(event({ allow_waitlist: true, waitlist_count: 0 }), true, es)?.subtitle).toBe(
            'Te avisamos si se libera un cupo.',
        );
    });

    it('offers the waitlist or a disabled full button when full', () => {
        expect(ticketBarContent(event({ allow_waitlist: true }), true, es)).toMatchObject({
            action: 'waitlist',
            actionLabel: 'Unirme a la lista de espera',
        });
        expect(ticketBarContent(event(), true, en)).toMatchObject({ action: 'full', title: 'Full', actionLabel: 'Event full' });
    });

    it('asks non-members to join the community', () => {
        const content = ticketBarContent(event({ viewer: { is_creator: false, can_edit: false, can_register: false } }), false, es);
        expect(content).toMatchObject({ title: 'Solo miembros', action: 'join', actionLabel: 'Unirme a la comunidad' });
    });

    it('shows only a note for ended or cancelled events', () => {
        expect(ticketBarContent(event({ has_ended: true }), false, es)).toEqual({ title: 'Este evento ya terminó.', action: null });
        expect(ticketBarContent(event({ status: 'cancelled' }), false, en)?.action).toBeNull();
    });

    it('offers edit on a draft only to editors', () => {
        expect(ticketBarContent(event({ status: 'draft' }), false, es)).toBeNull();
        expect(
            ticketBarContent(event({ status: 'draft', viewer: { is_creator: true, can_edit: true, can_register: true } }), false, es)?.action,
        ).toBe('edit');
    });

    it('shows the current answer for maybe and not going', () => {
        expect(ticketBarContent(event({ registration: reg('maybe') }), false, es)).toMatchObject({
            title: 'Tu respuesta: Quizás',
            action: 'changeAnswer',
        });
        expect(ticketBarContent(event({ registration: reg('not_going') }), false, en)?.action).toBe('changeAnswer');
    });

    it('hides the bar once the stamp and the panel take over', () => {
        ['going', 'waitlist', 'pending_approval', 'rejected'].forEach((status) =>
            expect(ticketBarContent(event({ registration: reg(status as Reg['status']) }), false, es)).toBeNull(),
        );
    });

    it('treats a cancelled registration as not registered', () => {
        expect(ticketBarContent(event({ registration: reg('cancelled_by_user') }), false, es)?.action).toBe('attend');
    });
});

describe('stampKindFor', () => {
    it('maps each live state to its stamp', () => {
        expect(stampKindFor(reg('going'))).toBe('going');
        expect(stampKindFor(reg('waitlist'))).toBe('waitlist');
        expect(stampKindFor(reg('pending_approval'))).toBe('pending');
        expect(stampKindFor(reg('going', 'pending_verification'))).toBe('pending');
        expect(stampKindFor(reg('maybe'))).toBeNull();
        expect(stampKindFor(reg('rejected'))).toBeNull();
        expect(stampKindFor(null)).toBeNull();
    });
});

describe('mapsUrl', () => {
    const location = { name: 'Parqueadero de Pance', address: null, lat: null, lng: null };

    it('builds the platform link from the place name', () => {
        expect(mapsUrl(location, 'ios')).toBe('maps://?q=Parqueadero%20de%20Pance');
        expect(mapsUrl(location, 'android')).toBe('geo:0,0?q=Parqueadero%20de%20Pance');
        expect(mapsUrl(location, 'web')).toBe('https://www.google.com/maps/search/?api=1&query=Parqueadero%20de%20Pance');
    });

    it('prefers the address', () => {
        expect(mapsUrl({ ...location, address: 'Cra 1 #2-3' }, 'android')).toBe('geo:0,0?q=Cra%201%20%232-3');
    });

    it('returns null without a place', () => {
        expect(mapsUrl({ name: null, address: null, lat: null, lng: null }, 'ios')).toBeNull();
        expect(mapsUrl(null, 'ios')).toBeNull();
    });
});

describe('dates', () => {
    const iso = new Date(2026, 11, 6, 7, 0).toISOString();

    it('writes the weekday and time', () => {
        expect(formatWeekdayClock(iso, 'es')).toMatch(/^Domingo, 7:00/);
        expect(formatWeekdayClock(iso, 'en')).toMatch(/^Sunday, 7:00/);
    });

    it('writes the poster line with and without a place', () => {
        expect(posterLine(event({ starts_at: iso }), es, 'es')).toMatch(/^7:00.* en Parqueadero de Pance$/);
        expect(posterLine(event({ starts_at: iso }), en, 'en')).toMatch(/^7:00.* at Parqueadero de Pance$/);
        expect(posterLine(event({ starts_at: iso, location: { name: null, address: null, lat: null, lng: null } }), es, 'es')).toMatch(
            /^7:00/,
        );
    });

    it('writes the stamp date without periods', () => {
        expect(formatStampDate(iso, 'es')).toBe('domingo 6 dic');
        expect(formatStampDate(iso, 'en')).toContain('Dec 6');
    });
});

describe('satisfiedRows', () => {
    const req = (overrides: Partial<RegistrationRequirement>): RegistrationRequirement => ({
        type: 'global',
        field_key: 'blood_type',
        custom_field_id: null,
        label: 'Tipo de sangre',
        is_required: true,
        verification_level: 'none' as RegistrationRequirement['verification_level'],
        display_order: 1,
        constraints: {},
        already_satisfied: true,
        ...overrides,
    });

    it('lists only satisfied fields, with their value', () => {
        const rows = satisfiedRows([
            req({ current_value: 'O+' }),
            req({ field_key: 'phone_number', label: 'Teléfono', already_satisfied: false }),
        ]);
        expect(rows).toEqual([{ key: 'blood_type', label: 'Tipo de sangre', value: 'O+' }]);
    });

    it('joins a structured value into one phrase', () => {
        const rows = satisfiedRows([
            req({
                field_key: 'emergency_contact',
                label: 'Contacto de emergencia',
                current_value: { name: 'Marta', phone: '315 555 01 77' },
            }),
        ]);
        expect(rows[0].value).toBe('Marta, 315 555 01 77');
    });

    it('keeps a satisfied field without a value', () => {
        expect(satisfiedRows([req({ current_value: undefined })])[0].value).toBe('');
    });
});
