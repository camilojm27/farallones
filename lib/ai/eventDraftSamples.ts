import type { EventDifficulty } from '../../types';
import type { EventDraft } from './eventDraft';

/**
 * FARA-75 — the ten Spanish sentences the feature must get right. The AI
 * diagnostics screen runs them against the real model (phone or cloud) and
 * `checkSample` grades each field, so the same list proves it on the
 * compatible phone and on the TECNO.
 *
 * `expect` lists only what the sentence states. A field left out must come
 * back empty: that is the "never invented" half of the criterion.
 * Days are relative to the moment the check runs. An activity that stays in
 * one place (yoga in the park) has that place as its meeting point; a
 * destination (the Pance river) never does.
 */

export type ExpectedDay = { weekday: number } | { offsetDays: number } | { month: number; day: number };

export interface EventDraftSample {
    phrase: string;
    expect: {
        titleIncludes?: string;
        difficulty?: EventDifficulty;
        day?: ExpectedDay;
        startTime?: string;
        endTime?: string;
        meetingPointIncludes?: string;
        capacity?: number;
        equipmentIncludes?: string;
    };
}

export const EVENT_DRAFT_SAMPLES: EventDraftSample[] = [
    {
        phrase: 'Salida nivel medio al Pico de Loro este domingo a las 6:30 am, nos vemos en la bomba de Pance, máximo 15 cupos y llevar hidratación',
        expect: { titleIncludes: 'Pico de Loro', difficulty: 'moderate', day: { weekday: 0 }, startTime: '06:30', meetingPointIncludes: 'Pance', capacity: 15, equipmentIncludes: 'hidrataci' },
    },
    {
        phrase: 'Caminata fácil al Cerro de las Tres Cruces mañana a las 5 de la tarde',
        expect: { titleIncludes: 'Tres Cruces', difficulty: 'easy', day: { offsetDays: 1 }, startTime: '17:00' },
    },
    {
        phrase: 'Rodada en bici a Dapa el sábado, salimos 7:00 desde el Parque del Perro, cupo para 20',
        expect: { titleIncludes: 'Dapa', day: { weekday: 6 }, startTime: '07:00', meetingPointIncludes: 'Perro', capacity: 20 },
    },
    {
        phrase: 'Ascenso exigente al Farallón el 13 de diciembre, salida 3:00 am de la Universidad del Valle, regreso a las 6 pm, llevar linterna, guantes y ropa impermeable',
        expect: { titleIncludes: 'Farall', difficulty: 'hard', day: { month: 12, day: 13 }, startTime: '03:00', endTime: '18:00', meetingPointIncludes: 'Universidad', equipmentIncludes: 'linterna' },
    },
    {
        phrase: 'Paseo al río Pance',
        expect: { titleIncludes: 'Pance' },
    },
    {
        phrase: 'Trote suave por el Bulevar del Río el miércoles a las 6 de la mañana',
        expect: { titleIncludes: 'Trote', day: { weekday: 3 }, startTime: '06:00', meetingPointIncludes: 'Bulevar' },
    },
    {
        phrase: 'Avistamiento de aves en el Km 18 pasado mañana, nos encontramos a las 5:30 en la entrada de la reserva, máximo 8 personas, traer binoculares',
        expect: { titleIncludes: 'aves', day: { offsetDays: 2 }, startTime: '05:30', meetingPointIncludes: 'reserva', capacity: 8, equipmentIncludes: 'binocular' },
    },
    {
        phrase: 'Travesía nivel alto a la laguna de El Silencio el viernes, salida 4 am desde la terminal, llevar bastones y almuerzo',
        expect: { titleIncludes: 'Silencio', difficulty: 'hard', day: { weekday: 5 }, startTime: '04:00', meetingPointIncludes: 'terminal', equipmentIncludes: 'bastones' },
    },
    {
        phrase: 'Yoga en el parque este jueves, sesión para principiantes, 25 cupos',
        expect: { titleIncludes: 'Yoga', difficulty: 'easy', day: { weekday: 4 }, meetingPointIncludes: 'parque', capacity: 25 },
    },
    {
        phrase: 'Salida al Chicoral hoy a las 2 pm desde la iglesia de La Buitrera, de 12 personas máximo',
        expect: { titleIncludes: 'Chicoral', day: { offsetDays: 0 }, startTime: '14:00', meetingPointIncludes: 'iglesia', capacity: 12 },
    },
];

export type SampleField = 'title' | 'difficulty' | 'day' | 'startTime' | 'endTime' | 'meetingPoint' | 'capacity' | 'equipment';

export interface SampleCheck {
    field: SampleField;
    ok: boolean;
}

const hhmm = (t: { hour: number; minute: number } | null) =>
    t ? `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}` : null;

const includes = (value: string | null, needle: string) =>
    !!value && value.toLocaleLowerCase('es').includes(needle.toLocaleLowerCase('es'));

function dayMatches(draft: EventDraft, expected: ExpectedDay, now: Date): boolean {
    if (!draft.day) return false;
    const date = new Date(draft.day.year, draft.day.month - 1, draft.day.day);
    if ('weekday' in expected) {
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const ahead = Math.round((date.getTime() - today.getTime()) / 86400000);
        return date.getDay() === expected.weekday && ahead >= 0 && ahead < 7;
    }
    if ('offsetDays' in expected) {
        const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + expected.offsetDays);
        return date.getTime() === target.getTime();
    }
    return draft.day.month === expected.month && draft.day.day === expected.day;
}

/** Grades every field: a stated one must match, an unstated one must be empty. */
export function checkSample(sample: EventDraftSample, draft: EventDraft, now: Date): SampleCheck[] {
    const e = sample.expect;
    const check = (field: SampleField, stated: boolean, matches: () => boolean, value: unknown): SampleCheck => ({
        field,
        ok: stated ? matches() : value === null,
    });
    return [
        // Every sentence names something, so a title is always expected.
        check('title', true, () => (e.titleIncludes ? includes(draft.title, e.titleIncludes) : draft.title !== null), draft.title),
        check('difficulty', !!e.difficulty, () => draft.difficulty === e.difficulty, draft.difficulty),
        check('day', !!e.day, () => dayMatches(draft, e.day!, now), draft.day),
        check('startTime', !!e.startTime, () => hhmm(draft.startTime) === e.startTime, draft.startTime),
        check('endTime', !!e.endTime, () => hhmm(draft.endTime) === e.endTime, draft.endTime),
        check('meetingPoint', !!e.meetingPointIncludes, () => includes(draft.meetingPoint, e.meetingPointIncludes!), draft.meetingPoint),
        check('capacity', e.capacity !== undefined, () => draft.capacity === e.capacity, draft.capacity),
        check('equipment', !!e.equipmentIncludes, () => includes(draft.equipment, e.equipmentIncludes!), draft.equipment),
    ];
}
