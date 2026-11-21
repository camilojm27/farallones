import type { TFunction } from 'i18next';

import type { EventDetail, RegistrationRequirement } from '../types';
import type { StampKind } from '../components/brand/logic';
import { isOpenToAll, spotsLeft } from './events';
import { extraDataRows } from './extraData';

/**
 * How an event reads on cards and on its detail screen: the sentences, the
 * stamp, the ticket bar and the maps link. Pure functions with the
 * translator passed in, so both languages are testable without a device.
 * Facts are joined into sentences, never with middle dots (guide, section 10).
 */

const LOCALE_TAGS: Record<string, string> = { es: 'es-CO', en: 'en-US' };

function tagFor(language: string): string {
    return LOCALE_TAGS[language] ?? LOCALE_TAGS.es;
}

function capitalize(text: string): string {
    return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

/** "5:30 a. m." / "5:30 AM" in the device's time zone. */
export function formatClock(iso: string, language: string): string {
    return new Date(iso).toLocaleTimeString(tagFor(language), { hour: 'numeric', minute: '2-digit' });
}

/** "Domingo, 7:00 a. m." / "Sunday, 7:00 AM". */
export function formatWeekdayClock(iso: string, language: string): string {
    const weekday = new Date(iso).toLocaleDateString(tagFor(language), { weekday: 'long' });
    return `${capitalize(weekday)}, ${formatClock(iso, language)}`;
}

/** "sábado 23 nov" / "Saturday, Nov 23": the second line of a "going" stamp. */
export function formatStampDate(iso: string, language: string): string {
    const text = new Date(iso)
        .toLocaleDateString(tagFor(language), { weekday: 'long', day: 'numeric', month: 'short' })
        .replace(/\./g, '');
    return language === 'en' ? text : text.replace(/,/g, '').replace(/ de /g, ' ');
}

/** Where the event happens, as a short noun phrase, or null. */
export function placeLabel(event: Pick<EventDetail, 'location' | 'mode'>, t: TFunction): string | null {
    if (event.location?.name) return event.location.name;
    return event.mode === 'virtual' ? t('events.online') : null;
}

/** The one line on a poster: "5:30 a. m. en Parqueadero de Pance", or just the time. */
export function posterLine(event: EventDetail, t: TFunction, language: string): string {
    const time = formatClock(event.starts_at, language);
    const place = placeLabel(event, t);
    return place ? t('eventCard.whenAt', { time, place }) : time;
}

// ---------------------------------------------------------------------------
// Stamp

/** The stamp a viewer's registration earns on the poster, or null for none. */
export function stampKindFor(registration: EventDetail['registration']): StampKind | null {
    if (!registration) return null;
    if (registration.verification_status === 'pending_verification') {
        return ['going', 'maybe', 'pending_approval', 'waitlist'].includes(registration.status) ? 'pending' : null;
    }
    switch (registration.status) {
        case 'going':
            return 'going';
        case 'waitlist':
            return 'waitlist';
        case 'pending_approval':
            return 'pending';
        default:
            return null;
    }
}

// ---------------------------------------------------------------------------
// Row sentence

/** The most useful fact about an event for someone scanning a list. */
export function eventRowFact(event: EventDetail, t: TFunction): string {
    const stamp = stampKindFor(event.registration);
    if (stamp === 'going') return t('eventCard.going');
    if (stamp === 'waitlist') return t('eventCard.waitlist');
    if (stamp === 'pending') return t('eventCard.pending');
    if (event.registration?.status === 'maybe') return t('eventCard.maybe');
    if (event.viewer?.can_register === false && !isOpenToAll(event)) return t('eventCard.membersOnly');
    const left = spotsLeft(event);
    if (left === 0) return t('eventCard.full');
    if (left !== null) return t('eventCard.spotsLeft', { count: left });
    if (event.attendee_count === 0) return t('eventCard.nobodyYet');
    return t('eventCard.count', { count: event.attendee_count });
}

/** "Moteros del Pacífico. Quedan 4 cupos." */
export function eventRowSentence(event: EventDetail, t: TFunction): string {
    const fact = eventRowFact(event, t);
    const community = event.community?.name?.trim();
    if (!community) return fact;
    return `${community.replace(/\.$/, '')}. ${fact}`;
}

// ---------------------------------------------------------------------------
// People

/** "Ana, Julián y 14 más" from the roster's names and the total going. */
export function attendeeSample(names: (string | null)[], total: number, t: TFunction, shown = 2): string {
    const first = names
        .map((name) => name?.trim().split(/\s+/)[0] ?? '')
        .filter(Boolean)
        .slice(0, shown);
    if (first.length === 0) return '';
    const rest = Math.max(total - first.length, 0);
    if (rest > 0) return t('eventDetail.sampleMore', { names: first.join(', '), count: rest });
    if (first.length === 1) return first[0];
    return t('eventDetail.sampleTwo', {
        first: first.slice(0, -1).join(', '),
        second: first[first.length - 1],
    });
}

/** "Van 16 de 20" or "Van 16". */
export function peopleCount(event: Pick<EventDetail, 'attendee_count' | 'capacity'>, t: TFunction): string {
    return event.capacity
        ? t('eventDetail.peopleWithCapacity', { count: event.attendee_count, capacity: event.capacity })
        : t('eventDetail.people', { count: event.attendee_count });
}

// ---------------------------------------------------------------------------
// Ticket bar

export type TicketAction = 'attend' | 'waitlist' | 'full' | 'join' | 'edit' | 'changeAnswer' | null;

export type TicketContent = {
    title: string;
    subtitle?: string;
    action: TicketAction;
    actionLabel?: string;
};

/**
 * What the ticket bar says for the viewer's state, or null when the screen
 * shows no bar (already going, on the waitlist, pending or rejected: those
 * live in the panel instead). `isFull` comes from the registration form when
 * it is loaded, which knows about people already waiting.
 */
export function ticketBarContent(
    event: EventDetail,
    isFull: boolean,
    t: TFunction,
    /** The viewer already asked to join the event's community and waits for an answer. */
    joinPending = false,
): TicketContent | null {
    const reg = event.registration;
    const registered = !!reg && reg.status !== 'cancelled_by_user';

    if (event.status === 'cancelled') return { title: t('event.cancelledBanner'), action: null };
    if (event.status === 'draft') {
        return event.viewer?.can_edit
            ? { title: t('eventDetail.draftTitle'), action: 'edit', actionLabel: t('event.editPublish') }
            : null;
    }
    if (event.has_ended) return { title: t('event.endedNote'), action: null };

    if (registered) {
        if (stampKindFor(reg) !== null || reg.status === 'rejected') return null;
        if (reg.status === 'maybe' || reg.status === 'not_going') {
            const answer = t(reg.status === 'maybe' ? 'event.segMaybe' : 'event.segNotGoing');
            return {
                title: t('eventDetail.yourAnswer', { answer }),
                action: 'changeAnswer',
                actionLabel: t('eventDetail.changeAnswer'),
            };
        }
        return null;
    }

    if (event.viewer?.can_register === false) {
        if (joinPending) {
            return { title: t('events.joinPendingTitle'), subtitle: t('events.joinPendingHint'), action: null };
        }
        return {
            title: t('events.membersOnly'),
            subtitle: t('events.joinToAttendHint'),
            action: event.community?.slug ? 'join' : null,
            actionLabel: event.community?.slug ? t('events.joinCommunity') : undefined,
        };
    }

    if (isFull) {
        return event.allow_waitlist
            ? {
                  title: t('events.full'),
                  subtitle: event.waitlist_count
                      ? t('eventDetail.waitlistAhead', { count: event.waitlist_count })
                      : t('eventDetail.waitlistHint'),
                  action: 'waitlist',
                  actionLabel: t('event.joinWaitlist'),
              }
            : { title: t('events.full'), action: 'full', actionLabel: t('event.eventFull') };
    }

    const left = spotsLeft(event);
    return {
        title: left !== null ? t('events.spotsLeft', { count: left }) : t('events.going', { count: event.attendee_count }),
        subtitle: isOpenToAll(event) ? t('eventDetail.noMembershipShort') : event.community?.name,
        action: 'attend',
        actionLabel: t('event.attend'),
    };
}

// ---------------------------------------------------------------------------
// Maps

/**
 * A link that opens the platform's maps app on the meeting point: Apple Maps
 * on iOS, the `geo:` intent on Android, Google Maps on the web. Null when
 * the event has no place to search for.
 */
export function mapsUrl(
    location: EventDetail['location'] | null | undefined,
    platform: 'ios' | 'android' | string,
): string | null {
    const query = (location?.address?.trim() || location?.name?.trim()) ?? '';
    if (!query) return null;
    const q = encodeURIComponent(query);
    if (platform === 'ios') return `maps://?q=${q}`;
    if (platform === 'android') return `geo:0,0?q=${q}`;
    return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

// ---------------------------------------------------------------------------
// Confirmation sheet

export type SatisfiedRow = { key: string; label: string; value: string };

/**
 * The data the organizers will see, from the requirements the profile
 * already covers: one label and one value per field, structured values
 * joined into a phrase ("Marta, 315 555 01 77").
 */
export function satisfiedRows(requirements: RegistrationRequirement[]): SatisfiedRow[] {
    return requirements
        .filter((r) => r.already_satisfied)
        .map((r): SatisfiedRow => {
            const key = r.field_key ?? `custom:${r.custom_field_id}`;
            const value = r.current_value;
            if (value === undefined || value === null || value === '') return { key, label: r.label, value: '' };
            const [row] = extraDataRows({ [r.field_key ?? key]: value });
            if (!row) return { key, label: r.label, value: '' };
            const text = row.parts ? row.parts.map((part) => part.value).join(', ') : (row.value ?? '');
            return { key, label: r.label || row.label, value: text };
        });
}
