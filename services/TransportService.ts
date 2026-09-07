import axios from '../utils/axios';
import type { EventVehicleOffer, OfferSeatPayload } from '../types';

interface ListResource<T> {
    data: T;
}

export const TransportService = {
    list: async (eventSlug: string): Promise<EventVehicleOffer[]> => {
        const response = await axios.get<ListResource<EventVehicleOffer[]>>(
            `/events/${eventSlug}/vehicles`,
        );
        return response.data.data ?? [];
    },

    offer: async (eventSlug: string, payload: OfferSeatPayload): Promise<EventVehicleOffer> => {
        const response = await axios.post<ListResource<EventVehicleOffer>>(
            `/events/${eventSlug}/vehicles`,
            payload,
        );
        return response.data.data;
    },

    updateOffer: async (
        eventSlug: string,
        offerId: number,
        payload: Partial<OfferSeatPayload>,
    ): Promise<EventVehicleOffer> => {
        const response = await axios.patch<ListResource<EventVehicleOffer>>(
            `/events/${eventSlug}/vehicles/${offerId}`,
            payload,
        );
        return response.data.data;
    },

    deactivateOffer: async (eventSlug: string, offerId: number): Promise<void> => {
        await axios.delete(`/events/${eventSlug}/vehicles/${offerId}`);
    },

    takeSeat: async (eventSlug: string, offerId: number): Promise<void> => {
        await axios.post(`/events/${eventSlug}/vehicles/${offerId}/seats`);
    },

    approveSeat: async (eventSlug: string, offerId: number, seatId: number): Promise<void> => {
        await axios.post(`/events/${eventSlug}/vehicles/${offerId}/seats/${seatId}/approve`);
    },

    cancelSeat: async (eventSlug: string, offerId: number, seatId: number): Promise<void> => {
        await axios.delete(`/events/${eventSlug}/vehicles/${offerId}/seats/${seatId}`);
    },
};
