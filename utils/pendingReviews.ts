import type { TFunction } from 'i18next';
import type { PendingReview } from '../types';

/**
 * The subtitle of a "to review" row on Home: only the non-zero counts, in
 * the order an organizer handles them, e.g. "2 solicitudes · 1 inscripción".
 */
export function pendingReviewSummary(review: PendingReview, t: TFunction): string {
    return [
        review.join_requests > 0 ? t('home.pendingJoinRequests', { count: review.join_requests }) : null,
        review.event_registrations > 0 ? t('home.pendingRegistrations', { count: review.event_registrations }) : null,
        review.member_verifications > 0 ? t('home.pendingVerifications', { count: review.member_verifications }) : null,
    ]
        .filter(Boolean)
        .join(' · ');
}
