import type { TFunction } from 'i18next';

import type { EventDetail } from '../types';
import { hasLiveRegistration } from './events';
import { formatClock } from './eventPresentation';

/**
 * The Noche header of "Mis planes": one big word that answers "when is my
 * next outing?" and a sentence under it. Calendar days are counted in the
 * device's time zone, the same zone every date in the app is shown in.
 */

const LOCALE_TAGS: Record<string, string> = { es: 'es-CO', en: 'en-US' };

function tagFor(language: string): string {
    return LOCALE_TAGS[language] ?? LOCALE_TAGS.es;
}

/** Whole calendar days from `from` to `to` in local time (0 = same day), DST-safe. */
export function calendarDayDiff(from: Date, to: Date): number {
    const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((b - a) / 86_400_000);
}

export type NextPlan = { event: EventDetail; organizer: boolean };

/**
 * The viewer's next outing: the soonest upcoming event they hold a live
 * registration for, or one they created. Ended events and days already past
 * never count.
 */
export function nextPlan(events: EventDetail[], now: Date, userId?: number | null): NextPlan | null {
    const candidates = events
        .filter((event) => !event.has_ended && event.status !== 'cancelled')
        .filter((event) => calendarDayDiff(now, new Date(event.starts_at)) >= 0)
        .map((event) => {
            const organizer = !!event.viewer?.is_creator || (userId != null && event.creator_id === userId);
            return { event, organizer, attending: hasLiveRegistration(event) };
        })
        .filter((c) => c.organizer || c.attending)
        .sort((a, b) => new Date(a.event.starts_at).getTime() - new Date(b.event.starts_at).getTime());

    const first = candidates[0];
    return first ? { event: first.event, organizer: first.organizer } : null;
}

export type HomeHeadline = { word: string; sentence: string; plan: NextPlan | null };

function capitalize(text: string): string {
    return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

/** The big word for a day: "Hoy", "Mañana", the weekday within a week, else the date. */
export function dayWord(iso: string, now: Date, t: TFunction, language: string): string {
    const date = new Date(iso);
    const diff = calendarDayDiff(now, date);
    if (diff === 0) return t('home.headline.today');
    if (diff === 1) return t('home.headline.tomorrow');
    if (diff > 1 && diff <= 6) return capitalize(date.toLocaleDateString(tagFor(language), { weekday: 'long' }));
    const month = date.toLocaleDateString(tagFor(language), { month: 'long' });
    return t('home.headline.date', { day: date.getDate(), month });
}

export function homeHeadline(
    events: EventDetail[],
    now: Date,
    t: TFunction,
    language: string,
    userId?: number | null,
): HomeHeadline {
    const plan = nextPlan(events, now, userId);
    if (!plan) {
        return { word: t('home.headline.none'), sentence: t('home.headline.noneHint'), plan: null };
    }

    const { event, organizer } = plan;
    const word = dayWord(event.starts_at, now, t, language);

    if (organizer) {
        const sentence = event.capacity
            ? t('home.headline.organizingWithCapacity', {
                  title: event.title,
                  count: event.attendee_count,
                  capacity: event.capacity,
              })
            : t('home.headline.organizing', { title: event.title, count: event.attendee_count });
        return { word, sentence, plan };
    }

    const diff = calendarDayDiff(now, new Date(event.starts_at));
    const time = formatClock(event.starts_at, language);
    const sentence =
        diff === 0
            ? t('home.headline.todayAt', { time })
            : diff === 1
              ? t('home.headline.tomorrowAt', { time })
              : t('home.headline.daysLeft', { count: diff });
    return { word, sentence, plan };
}
