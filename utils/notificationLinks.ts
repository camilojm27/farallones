import type { NotificationResourceRef } from '../types';

/**
 * FARA-26 — the in-app route a notification opens. Paths have no tab group,
 * so the screen opens inside the current tab. The destination screen loads
 * the resource itself and shows its own not-found / no-access state, which
 * is how a deleted resource or a revoked permission is handled.
 *
 * Returns null for a resource type this build does not know yet.
 */
export function notificationHref(resource: NotificationResourceRef | null): string | null {
    if (!resource?.slug) return null;
    const slug = encodeURIComponent(resource.slug);
    switch (resource.type) {
        case 'event':
            return `/event/${slug}`;
        case 'event_transport':
            return `/event/${slug}/transport`;
        case 'community':
            return `/community/${slug}`;
        case 'community_admin':
            return `/community/${slug}/admin`;
        case 'invite':
            // FARA-68 — `slug` carries the invite code.
            return `/invite/${slug}`;
        default:
            return null;
    }
}
