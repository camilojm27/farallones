import axios from '../utils/axios';
import type {
    EventDetail,
    RegistrationFormResponse,
    RegisterForEventPayload,
    RegisterForEventResponse,
    UpdateAttendancePayload,
    EventAttendee,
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

    listAttendees: async (slug: string): Promise<EventAttendee[]> => {
        const response = await axios.get<PaginatedResource<EventAttendee>>(
            `/events/${slug}/attendees`,
        );
        return response.data.data ?? [];
    },
};
