import axios from '../utils/axios';
import type { CommunityInvite, CreateInvitePayload, JoinRequest } from '../types';

interface ListResource<T> {
    data: T;
}

export const CommunityAdminService = {
    // ---- Join requests ----
    listJoinRequests: async (slug: string, status = 'pending'): Promise<JoinRequest[]> => {
        const response = await axios.get<ListResource<JoinRequest[]>>(
            `/communities/${slug}/join-requests`,
            { params: status ? { status } : {} },
        );
        return response.data.data ?? [];
    },

    approveJoinRequest: async (slug: string, id: number, reviewNote?: string): Promise<JoinRequest> => {
        const response = await axios.post<ListResource<JoinRequest>>(
            `/communities/${slug}/join-requests/${id}/approve`,
            reviewNote ? { review_note: reviewNote } : {},
        );
        return response.data.data;
    },

    rejectJoinRequest: async (slug: string, id: number, reviewNote?: string): Promise<JoinRequest> => {
        const response = await axios.post<ListResource<JoinRequest>>(
            `/communities/${slug}/join-requests/${id}/reject`,
            reviewNote ? { review_note: reviewNote } : {},
        );
        return response.data.data;
    },

    // ---- Invites ----
    listInvites: async (slug: string): Promise<CommunityInvite[]> => {
        const response = await axios.get<ListResource<CommunityInvite[]>>(
            `/communities/${slug}/invites`,
        );
        return response.data.data ?? [];
    },

    createInvite: async (slug: string, payload: CreateInvitePayload): Promise<CommunityInvite> => {
        const response = await axios.post<ListResource<CommunityInvite>>(
            `/communities/${slug}/invites`,
            payload,
        );
        return response.data.data;
    },

    revokeInvite: async (slug: string, id: number): Promise<void> => {
        await axios.delete(`/communities/${slug}/invites/${id}`);
    },
};
