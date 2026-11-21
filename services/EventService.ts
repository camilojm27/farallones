import axios from '../utils/axios';
import type {
    EventDetail,
    EventFormPayload,
    RegistrationFormResponse,
    RegisterForEventPayload,
    RegisterForEventResponse,
    UpdateAttendancePayload,
    EventAttendee,
    PublicEventAttendee,
} from '../types';

interface SingleResource<T> {
    data: T;
}

interface PaginatedResource<T> {
    data: T[];
}

export const EventService = {
    discover: async (): Promise<EventDetail[]> => {
        const response = await axios.get<PaginatedResource<EventDetail>>('/events/discover');
        return response.data.data ?? [];
    },

    getBySlug: async (slug: string): Promise<EventDetail> => {
        const response = await axios.get<SingleResource<EventDetail>>(`/events/${slug}`);
        return response.data.data;
    },

    create: async (communitySlug: string, payload: EventFormPayload): Promise<EventDetail> => {
        const response = await axios.post<SingleResource<EventDetail>>(
            `/communities/${communitySlug}/events`,
            payload,
        );
        return response.data.data;
    },

    update: async (slug: string, payload: Partial<EventFormPayload>): Promise<EventDetail> => {
        const response = await axios.patch<SingleResource<EventDetail>>(`/events/${slug}`, payload);
        return response.data.data;
    },

    publish: async (slug: string): Promise<EventDetail> => {
        const response = await axios.post<SingleResource<EventDetail>>(`/events/${slug}/publish`);
        return response.data.data;
    },

    cancel: async (slug: string): Promise<EventDetail> => {
        const response = await axios.post<SingleResource<EventDetail>>(`/events/${slug}/cancel`);
        return response.data.data;
    },

    remove: async (slug: string): Promise<void> => {
        await axios.delete(`/events/${slug}`);
    },

    getRegistrationForm: async (slug: string): Promise<RegistrationFormResponse> => {
        const response = await axios.get<SingleResource<RegistrationFormResponse>>(
            `/events/${slug}/registration-form`,
        );
        return response.data.data;
    },

    register: async (slug: string, payload: RegisterForEventPayload): Promise<RegisterForEventResponse> => {
        const response = await axios.post<SingleResource<RegisterForEventResponse>>(
            `/events/${slug}/register`,
            payload,
        );
        return response.data.data;
    },

    updateAttendance: async (
        attendeeId: number,
        payload: UpdateAttendancePayload,
    ): Promise<EventAttendee> => {
        const response = await axios.patch<SingleResource<EventAttendee>>(
            `/me/event-attendees/${attendeeId}`,
            payload,
        );
        return response.data.data;
    },

    /**
     * The roster as everyone sees it. The backend picks the shape from the
     * viewer's permissions, so call this only when the event's
     * `viewer.can_see_attendee_details` is false.
     */
    listAttendees: async (slug: string): Promise<PublicEventAttendee[]> => {
        const response = await axios.get<PaginatedResource<PublicEventAttendee>>(
            `/events/${slug}/attendees`,
        );
        return response.data.data ?? [];
    },

    /**
     * The detailed roster (contact details + extra_data, every live status).
     * Same endpoint; only valid when `viewer.can_see_attendee_details` is true.
     */
    listAttendeeDetails: async (slug: string): Promise<EventAttendee[]> => {
        const response = await axios.get<PaginatedResource<EventAttendee>>(
            `/events/${slug}/attendees`,
        );
        return response.data.data ?? [];
    },

    approveAttendee: async (slug: string, attendeeId: number, reviewNote?: string): Promise<EventAttendee> => {
        const response = await axios.post<SingleResource<EventAttendee>>(
            `/events/${slug}/attendees/${attendeeId}/approve`,
            reviewNote ? { review_note: reviewNote } : {},
        );
        return response.data.data;
    },

    rejectAttendee: async (slug: string, attendeeId: number, reviewNote?: string): Promise<EventAttendee> => {
        const response = await axios.post<SingleResource<EventAttendee>>(
            `/events/${slug}/attendees/${attendeeId}/reject`,
            reviewNote ? { review_note: reviewNote } : {},
        );
        return response.data.data;
    },
};
