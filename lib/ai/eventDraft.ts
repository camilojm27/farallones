import { z } from 'zod';
import { EVENT_DIFFICULTIES, type EventDifficulty } from '../../types';
import type { DayParts, TimeParts } from '../../utils/eventForm';
import { generate, type AiSource, type InferenceMode } from './index';

/**
 * FARA-75 — "create an outing from one sentence". The organizer writes or
 * dictates the basics; the model pulls out the fields and the form fills in.
 *
 * Phone first, cloud as fallback (`prefer_on_device`). The model only
 * extracts: everything it returns goes through `normalizeDraft`, which
 * resolves relative dates against the phone's own calendar, checks formats
 * and ranges, and drops whatever the sentence does not back up. Anything it
 * cannot read stays empty, never guessed.
 */

export const EVENT_DRAFT_MODE: InferenceMode = 'prefer_on_device';

/** Longest sentence the box accepts; keeps the prompt small for the phone model. */
export const MAX_PHRASE_LENGTH = 400;

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
const RELATIVE_DAYS = { today: 0, tomorrow: 1, day_after_tomorrow: 2 } as const;
const MAX_CAPACITY = 500;
const MAX_DAYS_AHEAD = 366;

const text = () => z.string().nullable().optional();

/**
 * What the model must answer. Deliberately loose (strings, nullable): a
 * field in the wrong shape is dropped by `normalizeDraft` instead of failing
 * the whole answer.
 */
export const eventDraftSchema = z.object({
    title: text().describe('Short title for the outing, in the language of the sentence. null if there is nothing to name it by.'),
    difficulty: text().describe(`One of ${EVENT_DIFFICULTIES.join(', ')}. Only if the sentence states a level; otherwise null.`),
    date: text().describe('YYYY-MM-DD, only when the sentence gives a day of the month. Otherwise null.'),
    weekday: text().describe(`English weekday (${WEEKDAYS.join(', ')}) when the sentence names one. Otherwise null.`),
    relative_day: text().describe('today, tomorrow or day_after_tomorrow when the sentence says so. Otherwise null.'),
    start_time: text().describe('Departure or meeting time as 24-hour HH:MM. null if not stated.'),
    end_time: text().describe('Return or end time as 24-hour HH:MM. null if not stated.'),
    meeting_point: text().describe('Where people meet, as written; or the place where the activity happens if it stays in one place. Never a destination. null if not stated.'),
    capacity: z.union([z.number(), z.string()]).nullable().optional().describe('Maximum number of people as an integer. null if not stated.'),
    equipment: text().describe('What to bring, as a short comma-separated list in the language of the sentence. null if not stated.'),
});

export type RawEventDraft = z.infer<typeof eventDraftSchema>;

export interface EventDraft {
    title: string | null;
    difficulty: EventDifficulty | null;
    day: DayParts | null;
    startTime: TimeParts | null;
    endTime: TimeParts | null;
    /** 1 when the return time is past midnight. */
    endDayOffset: number;
    meetingPoint: string | null;
    capacity: number | null;
    equipment: string | null;
}

export type EventDraftField = Exclude<keyof EventDraft, 'endDayOffset'>;

const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const toParts = (d: Date): DayParts => ({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() });

/** Instructions sent ahead of the sentence. English: the phone model is validated in English. */
export function buildEventDraftSystem(now: Date): string {
    const weekday = WEEKDAYS[now.getDay()];
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return [
        'You extract the details of a group outing (a hike, ride or meetup) from one sentence written by its organizer.',
        `Today is ${weekday} ${isoDay(now)} (${zone}).`,
        'Copy only what the sentence says. Never invent or assume a value: every field the sentence does not state is null.',
        'Title: the activity and the place the sentence names, in a few words ("Caminata al Cerro de las Tres Cruces", not just "Caminata fácil").',
        'Keep names, places and gear in the language of the sentence. Times use 24-hour HH:MM (6:30 am is 06:30, 2 pm is 14:00).',
        'Difficulty: easy for low, basic or beginner; moderate for medium or intermediate; hard for high, demanding or advanced.',
        'Meeting point: where people gather. When none is given but the activity happens at one place (yoga in a park, a run along a boulevard), use that place. A destination people travel to (a peak, a river, a lagoon) is never the meeting point.',
        'Sentence:',
    ].join('\n');
}

function cleanText(value: unknown, max: number): string | null {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim().replace(/\s+/g, ' ');
    if (!trimmed || /^(null|none|n\/a|ninguno|ninguna)$/i.test(trimmed)) return null;
    return trimmed.slice(0, max);
}

/** "06:30", "6:30", "6:30 pm", "18h30" → { hour, minute }; null when it does not read as a time. */
export function parseTime(value: unknown): TimeParts | null {
    const raw = cleanText(value, 20)?.toLowerCase().replace(/\s|\./g, '');
    if (!raw) return null;
    const match = raw.match(/^(\d{1,2})(?:[:h](\d{2}))?(am|pm)?$/);
    if (!match) return null;
    let hour = Number(match[1]);
    const minute = match[2] ? Number(match[2]) : 0;
    const meridiem = match[3];
    if (!match[2] && !meridiem) return null;
    if (meridiem) {
        if (hour < 1 || hour > 12) return null;
        if (meridiem === 'pm' && hour < 12) hour += 12;
        if (meridiem === 'am' && hour === 12) hour = 0;
    }
    if (hour > 23 || minute > 59) return null;
    return { hour, minute };
}

function parseIsoDay(value: unknown): Date | null {
    const raw = cleanText(value, 20);
    const match = raw?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const date = new Date(year, month - 1, day);
    // Rejects 2026-02-31 and the like, which Date silently rolls over.
    return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** How each weekday is written, so a day the model names can be checked against the sentence. */
const WEEKDAY_WORDS: Record<(typeof WEEKDAYS)[number], RegExp> = {
    sunday: /\bdomingo\b|\bsunday\b/i,
    monday: /\blunes\b|\bmonday\b/i,
    tuesday: /\bmartes\b|\btuesday\b/i,
    wednesday: /\bmi[eé]rcoles\b|\bwednesday\b/i,
    thursday: /\bjueves\b|\bthursday\b/i,
    friday: /\bviernes\b|\bfriday\b/i,
    saturday: /\bs[aá]bado\b|\bsaturday\b/i,
};

/**
 * "Today", "tomorrow" or "the day after", read straight from the sentence. In
 * Spanish "mañana" is also "morning": "6 de la mañana" is not tomorrow.
 */
export function relativeDayInPhrase(phrase: string): keyof typeof RELATIVE_DAYS | null {
    const text = phrase.toLocaleLowerCase('es');
    if (/pasado\s+ma[ñn]ana|day after tomorrow/.test(text)) return 'day_after_tomorrow';
    const withoutMorning = text.replace(/(de|por|en)\s+la\s+ma[ñn]ana/g, '');
    if (/(^|[^a-zñ])ma[ñn]ana([^a-zñ]|$)|\btomorrow\b/.test(withoutMorning)) return 'tomorrow';
    if (/(^|[^a-zñ])hoy([^a-zñ]|$)|\btoday\b|\btonight\b|esta noche|esta tarde/.test(text)) return 'today';
    return null;
}

/** The weekday the sentence names, when it names exactly one. */
export function weekdayInPhrase(phrase: string): number | null {
    const named = WEEKDAYS.filter((day) => WEEKDAY_WORDS[day].test(phrase));
    return named.length === 1 ? WEEKDAYS.indexOf(named[0]) : null;
}

/**
 * The outing's day, worked out here rather than trusted from the model: small
 * models are unreliable at calendar arithmetic, and the phone model both
 * misses days the sentence gives and fills days it never gave. "Hoy",
 * "mañana", "pasado mañana" and weekday names are read from the sentence
 * itself; the model is only needed for dates like "13 de diciembre", and
 * such a date counts only if the sentence writes its day number. Precedence:
 * relative day, then the date (if its weekday agrees with a named one), then
 * the next occurrence of the named weekday (today counts). Past dates and
 * dates more than a year away are dropped.
 */
export function resolveDay(raw: Pick<RawEventDraft, 'date' | 'weekday' | 'relative_day'>, now: Date, phrase: string): DayParts | null {
    const today = startOfDay(now);
    const inRange = (d: Date) => {
        const days = Math.round((startOfDay(d).getTime() - today.getTime()) / 86400000);
        return days >= 0 && days <= MAX_DAYS_AHEAD;
    };

    const relative = relativeDayInPhrase(phrase);
    if (relative) {
        return toParts(new Date(today.getFullYear(), today.getMonth(), today.getDate() + RELATIVE_DAYS[relative]));
    }

    const weekday = weekdayInPhrase(phrase) ?? -1;

    let date = parseIsoDay(raw.date);
    // A date whose day of the month the sentence never wrote is a guess.
    if (date && !new RegExp(`(^|\\D)0?${date.getDate()}(\\D|$)`).test(phrase)) date = null;
    // "el 3 de enero" said in November: the model may keep this year.
    if (date && !inRange(date)) {
        const nextYear = new Date(date.getFullYear() + 1, date.getMonth(), date.getDate());
        date = inRange(nextYear) ? nextYear : null;
    }
    if (date && (weekday === -1 || date.getDay() === weekday)) return toParts(date);

    if (weekday !== -1) {
        const ahead = (weekday - today.getDay() + 7) % 7;
        return toParts(new Date(today.getFullYear(), today.getMonth(), today.getDate() + ahead));
    }
    return null;
}

/** Words that show the sentence actually talks about a level. */
const DIFFICULTY_CUES = /nivel|dificultad|f[aá]cil|baj[ao]|b[aá]sic|principiante|medi[ao]|moderad|intermedi|dif[ií]cil|alt[ao]|exigente|avanzad|easy|moderate|medium|hard|level|beginner|advanced|demanding/i;
/** Words that show the sentence actually talks about a limit of people. */
const CAPACITY_CUES = /cupo|plaza|puesto|persona|participante|m[aá]ximo|l[ií]mite|spot|seat|people|max/i;

function parseCapacity(value: unknown, phrase: string): number | null {
    const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value.trim()) : NaN;
    if (!Number.isInteger(n) || n < 1 || n > MAX_CAPACITY) return null;
    // A number the sentence never wrote (or wrote as a distance, a time),
    // with no word about spots, is a guess: "Rodada de 60 km" has no capacity.
    const written = new RegExp(`\\b${n}\\b(?!\\s*(km|kms|kil[oó]metros?|k\\b|m\\b|metros?|mi\\b|millas?|miles?|h\\b|horas?|hours?|min|am\\b|pm\\b|:))`, 'i');
    if (!written.test(phrase) && !CAPACITY_CUES.test(phrase)) return null;
    return n;
}

function parseDifficulty(value: unknown, phrase: string): EventDifficulty | null {
    const code = cleanText(value, 20)?.toLowerCase();
    if (!code || !(EVENT_DIFFICULTIES as readonly string[]).includes(code)) return null;
    return DIFFICULTY_CUES.test(phrase) ? (code as EventDifficulty) : null;
}

/** Lowercase without accents, to compare the model's words with the sentence's. */
const fold = (text: string) => text.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Words that do not name a place by themselves. */
const PLACE_FILLER = new Set(['del', 'los', 'las', 'the', 'entrada', 'frente', 'punto', 'encuentro']);

/** Not a place anyone can meet at: "por la ciudad", a virtual meeting. */
const GENERIC_PLACES = /^((la|the)\s+)?(ciudad|city|virtual|en\s+l[ií]nea|online|internet|zoom|google\s+meet|meet|teams|hoy|ma[ñn]ana|today|tomorrow|tonight)$/i;

/**
 * A place the sentence names as where people go ("al Cerro de las Tres
 * Cruces", "hasta la laguna") is a destination, never the meeting point,
 * however the model labels it.
 */
export function parseMeetingPoint(value: unknown, phrase: string, title?: string | null): string | null {
    const place = cleanText(value, 255);
    if (!place || GENERIC_PLACES.test(place)) return null;
    // Small models copy the activity into every free field: "Rodada de 60 km"
    // as the meeting point of "Rodada de 60 km el jueves".
    if ((title && fold(title) === fold(place)) || fold(phrase).startsWith(fold(place))) return null;
    // A place the sentence never names is made up.
    const words = fold(place).match(/[a-z0-9]{3,}/g) ?? [];
    if (!words.some((word) => !PLACE_FILLER.has(word) && fold(phrase).includes(word.slice(0, 5)))) return null;
    const lowerPhrase = phrase.toLocaleLowerCase('es');
    const candidates = [place, place.replace(/^(el|la|los|las)\s+/i, '')].map((c) => c.toLocaleLowerCase('es'));
    for (const candidate of candidates) {
        const at = lowerPhrase.indexOf(candidate);
        if (at === -1) continue;
        const before = lowerPhrase.slice(0, at);
        // "al río Pance" with the model's "Pance": one common noun may sit in between.
        if (/\b(al|a|hacia|hasta|to)\s+((el|la|los|las|the)\s+)?([a-záéíóúñ]+\s+)?$/.test(before)) return null;
        break;
    }
    return place;
}

/**
 * A time counts only when the sentence writes its hour ("6", "18h30", "6 pm"
 * for 18:00) or says noon or midnight. Small models fill a usual start time
 * for sentences that give none.
 */
export function timeInPhrase(time: TimeParts | null, phrase: string): TimeParts | null {
    if (!time) return null;
    const text = fold(phrase);
    if (time.minute === 0 && time.hour === 12 && /mediodia|\bnoon\b/.test(text)) return time;
    if (time.minute === 0 && time.hour === 0 && /medianoche|midnight/.test(text)) return time;
    const hours = new Set([time.hour, time.hour % 12 || 12]);
    return [...hours].some((hour) => new RegExp(`(^|[^0-9])0?${hour}([^0-9]|$)`).test(text)) ? time : null;
}

/** Words that say nothing about the item itself. */
const GEAR_FILLER = new Set(['los', 'las', 'del', 'con', 'una', 'uno', 'unos', 'unas', 'tus', 'sus', 'para', 'the', 'and', 'your', 'for', 'with', 'some']);

/** Words that ask people to bring something. */
const GEAR_CUE = /\b(llev[a-z]*|tra(e|er|igan?|igas)|bring|pack|necesit[a-z]*|need)\b/;

/**
 * Keeps the items of the gear list that the sentence asks people to bring:
 * after "llevar", "traer", "bring"…, by the start of one of their words. So
 * "llevar agua y bloqueador" keeps both, an invented "gorra" goes, and so does
 * "bici" from "Rodada en bici". Null when nothing is left.
 */
export function equipmentInPhrase(value: unknown, phrase: string): string | null {
    const list = cleanText(value, 500);
    if (!list) return null;
    const folded = fold(phrase);
    const cue = folded.match(GEAR_CUE);
    if (cue?.index === undefined) return null;
    const text = folded.slice(cue.index);
    const kept = list
        .split(/\s*(?:,|;|\by\b|\band\b|\be\b)\s*/i)
        .map((item) => item.trim())
        .filter((item) =>
            fold(item)
                .match(/[a-z]{3,}/g)
                ?.some((word) => !GEAR_FILLER.has(word) && text.includes(word.slice(0, 5))),
        );
    return kept.length ? kept.join(', ') : null;
}

/** Turns the model's answer into form values, dropping anything unreadable, unsupported or not in the sentence. */
export function normalizeDraft(raw: RawEventDraft, phrase: string, now: Date): EventDraft {
    const startTime = timeInPhrase(parseTime(raw.start_time), phrase);
    const endTime = startTime ? timeInPhrase(parseTime(raw.end_time), phrase) : null;
    const overnight = !!(startTime && endTime && endTime.hour * 60 + endTime.minute <= startTime.hour * 60 + startTime.minute);
    return {
        title: cleanText(raw.title, 160),
        difficulty: parseDifficulty(raw.difficulty, phrase),
        day: resolveDay(raw, now, phrase),
        startTime,
        endTime,
        endDayOffset: overnight ? 1 : 0,
        meetingPoint: parseMeetingPoint(raw.meeting_point, phrase, cleanText(raw.title, 160)),
        capacity: parseCapacity(raw.capacity, phrase),
        equipment: equipmentInPhrase(raw.equipment, phrase),
    };
}

/** The fields the draft actually filled, for the "filled from your sentence" summary. */
export function filledFields(draft: EventDraft): EventDraftField[] {
    return (Object.keys(draft) as (keyof EventDraft)[]).filter(
        (key): key is EventDraftField => key !== 'endDayOffset' && draft[key] !== null,
    );
}

export interface EventDraftResult {
    draft: EventDraft;
    source: AiSource;
    ms: number;
}

/**
 * Reads one sentence with the phone model (cloud as fallback). Throws `AiError`.
 * `mode` is only overridden by the AI diagnostics screen.
 */
export async function draftEventFromPhrase(
    phrase: string,
    { now = new Date(), mode = EVENT_DRAFT_MODE }: { now?: Date; mode?: InferenceMode } = {},
): Promise<EventDraftResult> {
    const sentence = phrase.trim().slice(0, MAX_PHRASE_LENGTH);
    const result = await generate({
        prompt: sentence,
        system: buildEventDraftSystem(now),
        mode,
        schema: eventDraftSchema,
    });
    return { draft: normalizeDraft(result.json ?? {}, sentence, now), source: result.source, ms: result.ms };
}
