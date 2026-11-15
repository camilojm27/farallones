import i18n from '../../i18n';
import { formatDate } from '../../utils/formatDate';
import type { IconName } from '../ui/Icon';
import type { AppNotification } from '../../types';

/**
 * Pure logic of the notification inbox: which mark tells the kind of notice,
 * how the list splits by time ("Hoy", "Esta semana", "Antes") and how "when"
 * reads in words ("Hace 2 horas").
 */

/** The leading glyph by the notice's family (the prefix of its `type`). */
export function notificationIcon(type: string): IconName {
    const family = type.split('.')[0];
    switch (family) {
        case 'transport':
            return 'car-outline';
        case 'community':
        case 'membership':
        case 'join_request':
            return 'people-outline';
        case 'invite':
            return 'mail-outline';
        case 'attendee':
            return 'checkmark-circle-outline';
        default:
            // A reminder (`event` + `reminder_due`) reads as time rather than as a date.
            return type.endsWith('reminder_due') ? 'time-outline' : 'calendar-outline';
    }
}

export type InboxGroup = 'today' | 'week' | 'earlier';

export interface InboxSection {
    key: InboxGroup;
    data: AppNotification[];
}

function startOfDay(date: Date): number {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

const DAY = 24 * 60 * 60 * 1000;

export function inboxGroup(createdAt: string, now: Date): InboxGroup {
    const time = new Date(createdAt).getTime();
    const today = startOfDay(now);
    if (time >= today) return 'today';
    if (time >= today - 6 * DAY) return 'week';
    return 'earlier';
}

/** The inbox (newest first) in time sections, keeping the order and dropping empty ones. */
export function inboxSections(items: AppNotification[], now: Date): InboxSection[] {
    const sections: InboxSection[] = [
        { key: 'today', data: [] },
        { key: 'week', data: [] },
        { key: 'earlier', data: [] },
    ];
    for (const item of items) {
        sections.find((s) => s.key === inboxGroup(item.created_at, now))!.data.push(item);
    }
    return sections.filter((s) => s.data.length > 0);
}

function clock(date: Date): string {
    const tag = i18n.language === 'en' ? 'en-US' : 'es-CO';
    return date.toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit' });
}

/**
 * When it happened, in words: "Hace un momento", "Hace 5 minutos", "Hace 2
 * horas", "Ayer a las 4:30 p. m.", and further back the day itself
 * ("3 de noviembre").
 */
export function notificationWhen(createdAt: string, now: Date): string {
    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime())) return '';
    const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
    if (minutes < 1) return i18n.t('notifications.time.now');
    if (minutes < 60) return i18n.t('notifications.time.minutes', { count: minutes });
    if (date.getTime() >= startOfDay(now)) {
        return i18n.t('notifications.time.hours', { count: Math.floor(minutes / 60) });
    }
    if (date.getTime() >= startOfDay(now) - DAY) {
        return i18n.t('notifications.time.yesterday', { time: clock(date) });
    }
    const sameYear = date.getFullYear() === now.getFullYear();
    return formatDate(createdAt, sameYear ? { month: 'long', day: 'numeric' } : { year: 'numeric', month: 'long', day: 'numeric' });
}
