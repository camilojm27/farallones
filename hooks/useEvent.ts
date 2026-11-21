import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EventService } from '../services/EventService';
import { feedKeys } from './useFeed';
import { communityKeys } from './useCommunity';
import { offerPushAfterRegistration } from '../utils/pushNotifications';
import type {
    EventFormPayload,
    RegisterForEventPayload,
    UpdateAttendancePayload,
} from '../types';

export const eventKeys = {
    all: ['events'] as const,
    discover: () => [...eventKeys.all, 'discover'] as const,
    detail: (slug: string) => [...eventKeys.all, 'detail', slug] as const,
    attendees: (slug: string) => [...eventKeys.all, slug, 'attendees'] as const,
    registrationForm: (slug: string) => [...eventKeys.all, slug, 'registration-form'] as const,
};

export function useDiscoverEvents() {
    return useQuery({
        queryKey: eventKeys.discover(),
        queryFn: () => EventService.discover(),
    });
}

export function useEvent(slug: string | undefined) {
    return useQuery({
        queryKey: slug ? eventKeys.detail(slug) : ['events', 'detail', 'none'],
        queryFn: () => EventService.getBySlug(slug as string),
        enabled: !!slug,
    });
}

/** Public roster (first name + last initial). For viewers without attendee details. */
export function useEventAttendees(slug: string | undefined, enabled = true) {
    return useQuery({
        queryKey: slug ? [...eventKeys.attendees(slug), 'public'] : ['events', 'none', 'attendees', 'public'],
        queryFn: () => EventService.listAttendees(slug as string),
        enabled: !!slug && enabled,
    });
}

/**
 * Detailed roster for reviewers. Pass the event's
 * `viewer.can_see_attendee_details` as `enabled`. Shares the attendees key
 * prefix, so every existing invalidation refreshes it too.
 */
export function useEventAttendeeDetails(slug: string | undefined, enabled = true) {
    return useQuery({
        queryKey: slug ? [...eventKeys.attendees(slug), 'details'] : ['events', 'none', 'attendees', 'details'],
        queryFn: () => EventService.listAttendeeDetails(slug as string),
        enabled: !!slug && enabled,
    });
}

export function useEventRegistrationForm(slug: string | undefined, enabled = true) {
    return useQuery({
        queryKey: slug ? eventKeys.registrationForm(slug) : ['events', 'none', 'registration-form'],
        queryFn: () => EventService.getRegistrationForm(slug as string),
        enabled: !!slug && enabled,
    });
}

export function useRegisterForEvent(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: RegisterForEventPayload) => EventService.register(slug, payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: eventKeys.detail(slug) });
            qc.invalidateQueries({ queryKey: eventKeys.attendees(slug) });
            qc.invalidateQueries({ queryKey: eventKeys.registrationForm(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.discover() });
            // FARA-26 — the moment push is clearly useful; asks at most once.
            void offerPushAfterRegistration();
        },
    });
}

export function useCreateEvent(communitySlug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: EventFormPayload) => EventService.create(communitySlug, payload),
        onSuccess: (event) => {
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.discover() });
            qc.invalidateQueries({ queryKey: communityKeys.events(communitySlug) });
            qc.invalidateQueries({ queryKey: communityKeys.detail(communitySlug) });
            qc.setQueryData(eventKeys.detail(event.slug), event);
        },
    });
}

export function useUpdateEvent(slug: string, communitySlug?: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: Partial<EventFormPayload>) => EventService.update(slug, payload),
        onSuccess: (event) => {
            qc.setQueryData(eventKeys.detail(slug), event);
            qc.invalidateQueries({ queryKey: eventKeys.detail(slug) });
            if (communitySlug) {
                qc.invalidateQueries({ queryKey: communityKeys.events(communitySlug) });
            }
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.discover() });
        },
    });
}

export function usePublishEvent(communitySlug?: string) {
    const qc = useQueryClient();
    return useMutation({
        // Slug is passed at call time so the create→publish flow can publish
        // the freshly created event (its slug isn't known when the hook binds).
        mutationFn: (slug: string) => EventService.publish(slug),
        onSuccess: (event) => {
            qc.setQueryData(eventKeys.detail(event.slug), event);
            qc.invalidateQueries({ queryKey: eventKeys.detail(event.slug) });
            if (communitySlug) {
                qc.invalidateQueries({ queryKey: communityKeys.events(communitySlug) });
                qc.invalidateQueries({ queryKey: communityKeys.detail(communitySlug) });
            }
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.discover() });
        },
    });
}

export function useCancelEvent(slug: string, communitySlug?: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => EventService.cancel(slug),
        onSuccess: (event) => {
            qc.setQueryData(eventKeys.detail(slug), event);
            qc.invalidateQueries({ queryKey: eventKeys.detail(slug) });
            if (communitySlug) {
                qc.invalidateQueries({ queryKey: communityKeys.events(communitySlug) });
            }
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.discover() });
        },
    });
}

export function useDeleteEvent(slug: string, communitySlug?: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => EventService.remove(slug),
        onSuccess: () => {
            qc.removeQueries({ queryKey: eventKeys.detail(slug) });
            if (communitySlug) {
                qc.invalidateQueries({ queryKey: communityKeys.events(communitySlug) });
                qc.invalidateQueries({ queryKey: communityKeys.detail(communitySlug) });
            }
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.discover() });
        },
    });
}

export function useUpdateAttendance(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ attendeeId, ...payload }: UpdateAttendancePayload & { attendeeId: number }) =>
            EventService.updateAttendance(attendeeId, payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: eventKeys.detail(slug) });
            qc.invalidateQueries({ queryKey: eventKeys.attendees(slug) });
            qc.invalidateQueries({ queryKey: eventKeys.registrationForm(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.discover() });
        },
    });
}

export function useReviewEventAttendee(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({
            attendeeId,
            action,
            reviewNote,
        }: {
            attendeeId: number;
            action: 'approve' | 'reject';
            reviewNote?: string;
        }) =>
            action === 'approve'
                ? EventService.approveAttendee(slug, attendeeId, reviewNote)
                : EventService.rejectAttendee(slug, attendeeId, reviewNote),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: eventKeys.detail(slug) });
            qc.invalidateQueries({ queryKey: eventKeys.attendees(slug) });
            qc.invalidateQueries({ queryKey: eventKeys.registrationForm(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.discover() });
        },
    });
}

/** A slug supplied at submit time also supports create → upload → save. */
export function useSaveEvent(communitySlug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ slug, payload }: { slug?: string; payload: Partial<EventFormPayload> }) =>
            slug ? EventService.update(slug, payload) : EventService.create(communitySlug, payload as EventFormPayload),
        onSuccess: (event) => {
            qc.setQueryData(eventKeys.detail(event.slug), event);
            qc.invalidateQueries({ queryKey: eventKeys.detail(event.slug) });
            qc.invalidateQueries({ queryKey: communityKeys.events(communitySlug) });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.discover() });
        },
    });
}
