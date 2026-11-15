import i18n from '../../i18n';
import { formatDate } from '../../utils/formatDate';

const DAY = 86_400_000;

function startOfDay(value: Date): number {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
}

/** Whole calendar days between `iso` and `now` (0 = today). */
export function daysSince(iso: string, now: Date = new Date()): number {
    const then = new Date(iso);
    if (Number.isNaN(then.getTime())) return 0;
    return Math.max(0, Math.round((startOfDay(now) - startOfDay(then)) / DAY));
}

/** "30 de noviembre", with the year only when it is not this year's. */
export function dayAndMonth(iso: string, now: Date = new Date()): string {
    const date = new Date(iso);
    const sameYear = !Number.isNaN(date.getTime()) && date.getFullYear() === now.getFullYear();
    return formatDate(
        iso,
        sameYear ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' },
    );
}

/** "Pidió entrar hace 2 días." — when a join request arrived, as a sentence. */
export function askedWhen(iso: string, now: Date = new Date()): string {
    const days = daysSince(iso, now);
    if (days === 0) return i18n.t('admin.askedToday');
    if (days === 1) return i18n.t('admin.askedYesterday');
    if (days < 30) return i18n.t('admin.askedDaysAgo', { count: days });
    return i18n.t('admin.askedOn', { date: dayAndMonth(iso, now) });
}

/** A person's display name, or the fallback when the account is gone. */
export function personName(
    user: { first_name?: string | null; last_name?: string | null; username?: string | null; email?: string | null } | null | undefined,
    fallback: string,
): string {
    if (!user) return fallback;
    const name = `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim();
    return name || user.username || user.email || fallback;
}

/** The API's message on a failed request, or a generic sentence. */
export function apiMessage(error: unknown, fallback: string): string {
    const message = (error as { response?: { data?: { message?: unknown } } })?.response?.data?.message;
    return typeof message === 'string' && message ? message : fallback;
}
