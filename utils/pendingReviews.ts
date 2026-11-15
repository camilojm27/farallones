import type { TFunction } from 'i18next';
import type { PendingReview } from '../types';

/** Joins phrases into a sentence fragment: "a", "a y b", "a, b y c". */
function joinAsSentence(items: string[], t: TFunction): string {
    if (items.length <= 1) return items[0] ?? '';
    return t('home.listAnd', { items: items.slice(0, -1).join(', '), last: items[items.length - 1] });
}

/**
 * What is waiting for an organizer, as a phrase: only the non-zero counts,
 * in the order an organizer handles them, e.g. "2 solicitudes y 1 inscripción".
 * Joined with words, never with middle dots (guide, section 10).
 */
export function pendingReviewSummary(review: Omit<PendingReview, 'community'>, t: TFunction): string {
    return joinAsSentence(
        [
            review.join_requests > 0 ? t('home.pendingJoinRequests', { count: review.join_requests }) : null,
            review.event_registrations > 0 ? t('home.pendingRegistrations', { count: review.event_registrations }) : null,
            review.member_verifications > 0 ? t('home.pendingVerifications', { count: review.member_verifications }) : null,
        ].filter((item): item is string => !!item),
        t,
    );
}

/** Everything waiting in one community. */
export function pendingTotal(review: Omit<PendingReview, 'community'>): number {
    return review.join_requests + review.event_registrations + review.member_verifications;
}

/** The counts of every community added up, for the single "to review" card on Home. */
export function combinePendingReviews(reviews: PendingReview[]): Omit<PendingReview, 'community'> {
    return reviews.reduce(
        (sum, r) => ({
            join_requests: sum.join_requests + r.join_requests,
            event_registrations: sum.event_registrations + r.event_registrations,
            member_verifications: sum.member_verifications + r.member_verifications,
        }),
        { join_requests: 0, event_registrations: 0, member_verifications: 0 },
    );
}
