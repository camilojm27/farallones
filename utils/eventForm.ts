import type { CommunityEvent, EventDifficulty, EventMode, EventRegistrationPolicy, EventVisibility } from '../types';

/**
 * The decisions behind the three-step event form, kept free of React so they
 * can be tested directly: what "repeat a previous outing" copies, how the
 * wall-clock date and times compose into the ISO instants the API takes, and
 * what each step validates.
 */

export type DayParts = { year: number; month: number; day: number };
export type TimeParts = { hour: number; minute: number };
export type FormStep = 1 | 2 | 3;

/** How far the suggested return time is from the departure. */
export const DEFAULT_DURATION_HOURS = 4;

/** Splits an instant into the device's wall-clock day and time of day. */
export function splitIso(value: string | null | undefined): { day: DayParts; time: TimeParts } | null {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return {
        day: { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() },
        time: { hour: date.getHours(), minute: date.getMinutes() },
    };
}

/** Day + time of day (+ whole days) as an ISO instant; '' while anything is missing. */
export function composeIso(day: DayParts | null, time: TimeParts | null, offsetDays = 0): string {
    if (!day || !time) return '';
    return new Date(day.year, day.month - 1, day.day + offsetDays, time.hour, time.minute).toISOString();
}

/** Whole calendar days from `from` to `to`. */
export function dayOffset(from: DayParts, to: DayParts): number {
    const a = Date.UTC(from.year, from.month - 1, from.day);
    const b = Date.UTC(to.year, to.month - 1, to.day);
    return Math.round((b - a) / 86400000);
}

/** The suggested return: the departure plus four hours, possibly past midnight. */
export function defaultEnd(time: TimeParts): { time: TimeParts; offsetDays: number } {
    const total = time.hour * 60 + time.minute + DEFAULT_DURATION_HOURS * 60;
    return {
        time: { hour: Math.floor(total / 60) % 24, minute: total % 60 },
        offsetDays: Math.floor(total / (24 * 60)),
    };
}

/** A previous event as the list endpoint returns it; the extra settings may be absent. */
export type CopySource = Pick<CommunityEvent, 'title' | 'description' | 'mode' | 'location' | 'visibility' | 'starts_at' | 'ends_at' | 'difficulty' | 'equipment'> & {
    registration_policy?: EventRegistrationPolicy;
    capacity?: number | null;
    allow_waitlist?: boolean;
    requires_transport?: boolean;
};

export type CopiedFields = {
    title: string;
    description: string;
    mode: EventMode;
    locationName: string;
    locationAddress: string;
    visibility: EventVisibility;
    registrationPolicy: EventRegistrationPolicy;
    capacityEnabled: boolean;
    capacity: string;
    allowWaitlist: boolean;
    requiresTransport: boolean;
    difficulty: EventDifficulty | null;
    equipment: string;
    /** Always null: the organizer picks the new date. */
    day: null;
    startTime: TimeParts | null;
    endTime: TimeParts | null;
    endDayOffset: number;
};

/** What "repeat a previous outing" puts in the form. The date stays empty. */
export function copyFromEvent(source: CopySource): CopiedFields {
    const start = splitIso(source.starts_at);
    const end = splitIso(source.ends_at);
    return {
        title: source.title,
        description: source.description ?? '',
        mode: source.mode,
        locationName: source.location?.name ?? '',
        locationAddress: source.location?.address ?? '',
        visibility: (source.visibility as EventVisibility) ?? 'members_only',
        registrationPolicy: source.registration_policy ?? 'auto',
        capacityEnabled: source.capacity != null,
        capacity: source.capacity != null ? String(source.capacity) : '',
        allowWaitlist: !!source.allow_waitlist,
        requiresTransport: !!source.requires_transport,
        difficulty: source.difficulty ?? null,
        equipment: source.equipment ?? '',
        day: null,
        startTime: start?.time ?? null,
        endTime: end?.time ?? null,
        endDayOffset: start && end ? Math.max(0, dayOffset(start.day, end.day)) : 0,
    };
}

export type StepValues = {
    title: string;
    day: DayParts | null;
    startTime: TimeParts | null;
    endTime: TimeParts | null;
    endDayOffset: number;
    mode: EventMode;
    virtualUrl: string;
    capacityEnabled: boolean;
    capacity: string;
};

/** Field name -> translation key of its message. Empty when the step is valid. */
export type StepErrors = Record<string, string>;

/** Validates only the fields the given step shows. */
export function validateStep(step: FormStep, v: StepValues): StepErrors {
    const errors: StepErrors = {};
    if (step === 1) {
        if (v.title.trim().length < 2) errors.title = 'eventForm.vTitle';
        const startsAt = composeIso(v.day, v.startTime);
        const endsAt = composeIso(v.day, v.endTime, v.endDayOffset);
        if (!startsAt) errors.starts_at = 'eventForm.vStart';
        if (!endsAt) errors.ends_at = 'eventForm.vEnd';
        if (startsAt && endsAt && new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
            errors.ends_at = 'eventForm.vEndAfter';
        }
        if (v.mode === 'virtual' && !v.virtualUrl.trim()) errors.virtual_url = 'eventForm.vVirtual';
    }
    if (step === 2 && v.capacityEnabled) {
        const n = Number(v.capacity);
        if (!Number.isInteger(n) || n < 1) errors.capacity = 'eventForm.vCapacity';
    }
    return errors;
}

/** First step (1-3) with an error, or null when everything is valid. */
export function firstInvalidStep(v: StepValues): FormStep | null {
    for (const step of [1, 2, 3] as FormStep[]) {
        if (Object.keys(validateStep(step, v)).length > 0) return step;
    }
    return null;
}

const LOCALE_TAGS: Record<string, string> = { es: 'es-CO', en: 'en-US' };
const tagFor = (language: string | undefined) => LOCALE_TAGS[language ?? ''] ?? LOCALE_TAGS.es;

/** "5:30 a. m." in the app language. */
export function formatTimeOfDay(time: TimeParts, language?: string): string {
    return new Intl.DateTimeFormat(tagFor(language), { hour: 'numeric', minute: '2-digit' })
        .format(new Date(2000, 0, 1, time.hour, time.minute));
}

/** Weekday and month for the day block ("Sábado, noviembre") and its day number. */
export function formatDayBlock(day: DayParts, language?: string): { caption: string; number: string; full: string } {
    const tag = tagFor(language);
    const date = new Date(day.year, day.month - 1, day.day);
    const weekday = new Intl.DateTimeFormat(tag, { weekday: 'long' }).format(date);
    const month = new Intl.DateTimeFormat(tag, { month: 'long' }).format(date);
    return {
        caption: `${weekday.charAt(0).toLocaleUpperCase(tag)}${weekday.slice(1)}, ${month}`,
        number: String(day.day),
        full: new Intl.DateTimeFormat(tag, { weekday: 'long', day: 'numeric', month: 'long' }).format(date),
    };
}
