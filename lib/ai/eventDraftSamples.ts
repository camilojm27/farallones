import type { EventDifficulty } from '../../types';
import type { EventDraft } from './eventDraft';

/**
 * FARA-75 — the sentences "create an outing from one sentence" must get
 * right: 30 in Spanish and 10 in English (the contest requires English). The
 * AI diagnostics screen runs them against the real model (phone or cloud),
 * several times each, and `checkSample` grades every field, so the same list
 * proves it on a phone, in Chrome and in the cloud.
 *
 * `expect` lists only what the sentence states. A field left out must come
 * back empty: that is the "never invented" half of the criterion. Days are
 * relative to the moment the check runs. An activity that stays in one place
 * (yoga in the park) has that place as its meeting point; a destination (the
 * Pance river) never does. A return time only counts with a departure time.
 * Some sentences are traps: "6 de la mañana" is not tomorrow, "temprano" is
 * not a time, "60 km" is not a spot limit, and some say nothing but a place.
 */

export type ExpectedDay = { weekday: number } | { offsetDays: number } | { month: number; day: number };

export interface EventDraftSample {
    lang: 'es' | 'en';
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

const es = (phrase: string, expect: EventDraftSample['expect']): EventDraftSample => ({ lang: 'es', phrase, expect });
const en = (phrase: string, expect: EventDraftSample['expect']): EventDraftSample => ({ lang: 'en', phrase, expect });

export const EVENT_DRAFT_SAMPLES: EventDraftSample[] = [
    // Spanish: the original ten.
    es('Salida nivel medio al Pico de Loro este domingo a las 6:30 am, nos vemos en la bomba de Pance, máximo 15 cupos y llevar hidratación', {
        titleIncludes: 'Pico de Loro', difficulty: 'moderate', day: { weekday: 0 }, startTime: '06:30', meetingPointIncludes: 'Pance', capacity: 15, equipmentIncludes: 'hidrataci',
    }),
    es('Caminata fácil al Cerro de las Tres Cruces mañana a las 5 de la tarde', {
        titleIncludes: 'Tres Cruces', difficulty: 'easy', day: { offsetDays: 1 }, startTime: '17:00',
    }),
    es('Rodada en bici a Dapa el sábado, salimos 7:00 desde el Parque del Perro, cupo para 20', {
        titleIncludes: 'Dapa', day: { weekday: 6 }, startTime: '07:00', meetingPointIncludes: 'Perro', capacity: 20,
    }),
    es('Ascenso exigente al Farallón el 13 de diciembre, salida 3:00 am de la Universidad del Valle, regreso a las 6 pm, llevar linterna, guantes y ropa impermeable', {
        titleIncludes: 'Farall', difficulty: 'hard', day: { month: 12, day: 13 }, startTime: '03:00', endTime: '18:00', meetingPointIncludes: 'Universidad', equipmentIncludes: 'linterna',
    }),
    es('Paseo al río Pance', { titleIncludes: 'Pance' }),
    es('Trote suave por el Bulevar del Río el miércoles a las 6 de la mañana', {
        titleIncludes: 'Trote', day: { weekday: 3 }, startTime: '06:00', meetingPointIncludes: 'Bulevar',
    }),
    es('Avistamiento de aves en el Km 18 pasado mañana, nos encontramos a las 5:30 en la entrada de la reserva, máximo 8 personas, traer binoculares', {
        titleIncludes: 'aves', day: { offsetDays: 2 }, startTime: '05:30', meetingPointIncludes: 'reserva', capacity: 8, equipmentIncludes: 'binocular',
    }),
    es('Travesía nivel alto a la laguna de El Silencio el viernes, salida 4 am desde la terminal, llevar bastones y almuerzo', {
        titleIncludes: 'Silencio', difficulty: 'hard', day: { weekday: 5 }, startTime: '04:00', meetingPointIncludes: 'terminal', equipmentIncludes: 'bastones',
    }),
    es('Yoga en el parque este jueves, sesión para principiantes, 25 cupos', {
        titleIncludes: 'Yoga', difficulty: 'easy', day: { weekday: 4 }, meetingPointIncludes: 'parque', capacity: 25,
    }),
    es('Salida al Chicoral hoy a las 2 pm desde la iglesia de La Buitrera, de 12 personas máximo', {
        titleIncludes: 'Chicoral', day: { offsetDays: 0 }, startTime: '14:00', meetingPointIncludes: 'iglesia', capacity: 12,
    }),

    // Spanish: twenty more, with spoken times and traps.
    es('Caminata nivel fácil a la cascada Chorro de Plata el domingo a las 6 y media de la mañana, llevar repelente', {
        titleIncludes: 'Chorro de Plata', difficulty: 'easy', day: { weekday: 0 }, startTime: '06:30', equipmentIncludes: 'repelente',
    }),
    es('Reunión virtual de planeación el martes a las 7 pm', { titleIncludes: 'planeaci', day: { weekday: 2 }, startTime: '19:00' }),
    es('Ciclopaseo nocturno el viernes, salimos a las 8 de la noche desde la Plazoleta Jairo Varela, cupo para 30', {
        titleIncludes: 'Ciclopaseo', day: { weekday: 5 }, startTime: '20:00', meetingPointIncludes: 'Jairo Varela', capacity: 30,
    }),
    es('Subida a Cristo Rey mañana temprano', { titleIncludes: 'Cristo Rey', day: { offsetDays: 1 } }),
    es('Viaje al lago Calima el 20 de diciembre, salida 5 am desde la terminal, regreso 4 pm, máximo 12 personas', {
        titleIncludes: 'Calima', day: { month: 12, day: 20 }, startTime: '05:00', endTime: '16:00', meetingPointIncludes: 'terminal', capacity: 12,
    }),
    es('Clase de escalada para principiantes el sábado a las 9 am en el muro de la Unidad Deportiva, llevar zapatos cómodos', {
        titleIncludes: 'escalada', difficulty: 'easy', day: { weekday: 6 }, startTime: '09:00', meetingPointIncludes: 'Unidad Deportiva', equipmentIncludes: 'zapatos',
    }),
    es('Travesía de dos días al Parque Nacional Farallones, salimos el sábado a las 4 am, nivel difícil, cupo de 10', {
        titleIncludes: 'Farallones', difficulty: 'hard', day: { weekday: 6 }, startTime: '04:00', capacity: 10,
    }),
    es('Caminata familiar al Ecoparque Río Pance', { titleIncludes: 'Pance' }),
    es('Rodada de 60 km el jueves, salida 5:15 am', { titleIncludes: 'Rodada', day: { weekday: 4 }, startTime: '05:15' }),
    es('Senderismo nivel medio hoy a las 3 de la tarde', { titleIncludes: 'Senderismo', difficulty: 'moderate', day: { offsetDays: 0 }, startTime: '15:00' }),
    es('Salida al Pico de Loro el 1 de enero a las 5 am', { titleIncludes: 'Pico de Loro', day: { month: 1, day: 1 }, startTime: '05:00' }),
    es('Yoga al aire libre mañana a las 7:30 am en el Parque del Perro, trae tu mat', {
        titleIncludes: 'Yoga', day: { offsetDays: 1 }, startTime: '07:30', meetingPointIncludes: 'Perro', equipmentIncludes: 'mat',
    }),
    es('Caminata a Dapa pasado mañana, salida 7 am y regreso a las 2 pm, con 25 cupos', {
        titleIncludes: 'Dapa', day: { offsetDays: 2 }, startTime: '07:00', endTime: '14:00', capacity: 25,
    }),
    es('Avistamiento de aves nivel bajo en la reserva Anahuac el miércoles', {
        titleIncludes: 'aves', difficulty: 'easy', day: { weekday: 3 }, meetingPointIncludes: 'Anahuac',
    }),
    es('Paseo en bici por la ciudad el lunes festivo a las 8 am, cupo máximo 40 personas, llevar casco', {
        titleIncludes: 'bici', day: { weekday: 1 }, startTime: '08:00', capacity: 40, equipmentIncludes: 'casco',
    }),
    es('Ascenso nocturno al Cerro de las Tres Cruces el viernes a las 10 pm, nivel exigente', {
        titleIncludes: 'Tres Cruces', difficulty: 'hard', day: { weekday: 5 }, startTime: '22:00',
    }),
    es('Salida de fotografía el domingo', { titleIncludes: 'fotograf', day: { weekday: 0 } }),
    es('Taller de primeros auxilios en montaña el sábado de 9 am a 12 del día en la sede de la Cruz Roja, 20 cupos', {
        titleIncludes: 'primeros auxilios', day: { weekday: 6 }, startTime: '09:00', endTime: '12:00', meetingPointIncludes: 'Cruz Roja', capacity: 20,
    }),
    es('Caminata suave para adultos mayores el miércoles a las 8 am', { titleIncludes: 'adultos mayores', day: { weekday: 3 }, startTime: '08:00' }),
    es('Excursión a San Cipriano el 3 de enero, salida 6 am de la terminal, llevar traje de baño y bloqueador, máximo 18 personas', {
        titleIncludes: 'San Cipriano', day: { month: 1, day: 3 }, startTime: '06:00', meetingPointIncludes: 'terminal', capacity: 18, equipmentIncludes: 'traje de baño',
    }),

    // English: the contest requires the app to work in English.
    en('Moderate hike to Pico de Loro this Sunday at 6:30 am, meet at the Pance gas station, 15 spots max, bring water', {
        titleIncludes: 'Pico de Loro', difficulty: 'moderate', day: { weekday: 0 }, startTime: '06:30', meetingPointIncludes: 'gas station', capacity: 15, equipmentIncludes: 'water',
    }),
    en('Easy walk tomorrow at 5 pm', { titleIncludes: 'walk', difficulty: 'easy', day: { offsetDays: 1 }, startTime: '17:00' }),
    en('Bike ride to Dapa on Saturday, leaving at 7:00 from Parque del Perro, 20 spots', {
        titleIncludes: 'Dapa', day: { weekday: 6 }, startTime: '07:00', meetingPointIncludes: 'Perro', capacity: 20,
    }),
    en('Hard climb to Farallón on December 13, leaving at 3 am from Universidad del Valle, back at 6 pm, bring a headlamp and gloves', {
        titleIncludes: 'Farall', difficulty: 'hard', day: { month: 12, day: 13 }, startTime: '03:00', endTime: '18:00', meetingPointIncludes: 'Universidad', equipmentIncludes: 'headlamp',
    }),
    en('Trip to the Pance river', { titleIncludes: 'Pance' }),
    en('Beginner yoga in the park on Thursday, 25 spots', {
        titleIncludes: 'yoga', difficulty: 'easy', day: { weekday: 4 }, meetingPointIncludes: 'park', capacity: 25,
    }),
    en('Birdwatching at Km 18 the day after tomorrow, meet at 5:30 at the reserve entrance, max 8 people, bring binoculars', {
        titleIncludes: 'Bird', day: { offsetDays: 2 }, startTime: '05:30', meetingPointIncludes: 'reserve', capacity: 8, equipmentIncludes: 'binocular',
    }),
    en('Night ride on Friday at 8 pm from Plazoleta Jairo Varela', {
        titleIncludes: 'ride', day: { weekday: 5 }, startTime: '20:00', meetingPointIncludes: 'Jairo Varela',
    }),
    en('Photography walk today at 4 pm', { titleIncludes: 'Photography', day: { offsetDays: 0 }, startTime: '16:00' }),
    en('60 km road ride on Wednesday, starting at 5:15 am', { titleIncludes: 'ride', day: { weekday: 3 }, startTime: '05:15' }),
];

export type SampleField = 'title' | 'difficulty' | 'day' | 'startTime' | 'endTime' | 'meetingPoint' | 'capacity' | 'equipment';

export const SAMPLE_FIELDS: readonly SampleField[] = ['title', 'difficulty', 'day', 'startTime', 'endTime', 'meetingPoint', 'capacity', 'equipment'];

/**
 * How a field went wrong: `missed` (the sentence said it, it came back
 * empty), `invented` (the sentence did not say it, it came back filled) or
 * `wrong` (both said and filled, but with the wrong value).
 */
export type SampleFailure = 'missed' | 'invented' | 'wrong';

export interface SampleCheck {
    field: SampleField;
    ok: boolean;
    failure?: SampleFailure;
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
    const check = (field: SampleField, stated: boolean, matches: () => boolean, value: unknown): SampleCheck => {
        const filled = value !== null;
        if (!stated) return filled ? { field, ok: false, failure: 'invented' } : { field, ok: true };
        if (!filled) return { field, ok: false, failure: 'missed' };
        return matches() ? { field, ok: true } : { field, ok: false, failure: 'wrong' };
    };
    return [
        // Every sentence names something, so a title is always expected.
        check('title', true, () => (e.titleIncludes ? includes(draft.title, e.titleIncludes) : true), draft.title),
        check('difficulty', !!e.difficulty, () => draft.difficulty === e.difficulty, draft.difficulty),
        check('day', !!e.day, () => dayMatches(draft, e.day!, now), draft.day),
        check('startTime', !!e.startTime, () => hhmm(draft.startTime) === e.startTime, draft.startTime),
        check('endTime', !!e.endTime, () => hhmm(draft.endTime) === e.endTime, draft.endTime),
        check('meetingPoint', !!e.meetingPointIncludes, () => includes(draft.meetingPoint, e.meetingPointIncludes!), draft.meetingPoint),
        check('capacity', e.capacity !== undefined, () => draft.capacity === e.capacity, draft.capacity),
        check('equipment', !!e.equipmentIncludes, () => includes(draft.equipment, e.equipmentIncludes!), draft.equipment),
    ];
}

export interface FieldTally {
    ok: number;
    missed: number;
    invented: number;
    wrong: number;
}

export interface SampleReport {
    readings: number;
    /** Readings where every field was right. */
    perfect: number;
    /** Readings that failed before grading (network, busy, bad format). */
    errors: number;
    fields: Record<SampleField, FieldTally>;
}

/** Totals many graded readings: per field, how often it was right, missed, invented or wrong. */
export function tallyReadings(readings: (SampleCheck[] | null)[]): SampleReport {
    const fields = Object.fromEntries(SAMPLE_FIELDS.map((f) => [f, { ok: 0, missed: 0, invented: 0, wrong: 0 }])) as Record<SampleField, FieldTally>;
    let perfect = 0;
    let errors = 0;
    for (const checks of readings) {
        if (!checks) {
            errors++;
            continue;
        }
        if (checks.every((c) => c.ok)) perfect++;
        for (const c of checks) fields[c.field][c.ok ? 'ok' : c.failure!]++;
    }
    return { readings: readings.length, perfect, errors, fields };
}
