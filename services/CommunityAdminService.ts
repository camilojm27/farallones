import axios from '../utils/axios';
import type {
    CommunityInvite,
    CommunityMember,
    CommunityRoleKey,
    CreateInvitePayload,
    JoinRequest,
    PendingVerification,
    VerifyApprovePayload,
} from '../types';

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

    // ---- Member verification queue ----
    listPendingVerifications: async (slug: string): Promise<PendingVerification[]> => {
        const response = await axios.get<ListResource<PendingVerification[]>>(
            `/communities/${slug}/pending-verifications`,
        );
        return response.data.data ?? [];
    },

    approveVerification: async (
        slug: string,
        userId: number,
        payload: VerifyApprovePayload = {},
    ): Promise<CommunityMember> => {
        const response = await axios.post<ListResource<CommunityMember>>(
            `/communities/${slug}/members/${userId}/verify-approve`,
            payload,
        );
        return response.data.data;
    },

    rejectVerification: async (
        slug: string,
        userId: number,
        reviewNote?: string,
    ): Promise<CommunityMember> => {
        const response = await axios.post<ListResource<CommunityMember>>(
            `/communities/${slug}/members/${userId}/verify-reject`,
            reviewNote ? { review_note: reviewNote } : {},
        );
        return response.data.data;
    },

    // ---- Member management ----
    updateMemberRole: async (
        slug: string,
        userId: number,
        roleKey: CommunityRoleKey,
    ): Promise<CommunityMember> => {
        const response = await axios.patch<ListResource<CommunityMember>>(
            `/communities/${slug}/members/${userId}`,
            { role_key: roleKey },
        );
        return response.data.data;
    },

    removeMember: async (slug: string, userId: number): Promise<CommunityMember> => {
        const response = await axios.delete<ListResource<CommunityMember>>(
            `/communities/${slug}/members/${userId}`,
        );
        return response.data.data;
    },

    banMember: async (slug: string, userId: number, reviewNote?: string): Promise<CommunityMember> => {
        const response = await axios.post<ListResource<CommunityMember>>(
            `/communities/${slug}/members/${userId}/ban`,
            reviewNote ? { review_note: reviewNote } : {},
        );
        return response.data.data;
    },

    unbanMember: async (slug: string, userId: number): Promise<CommunityMember> => {
        const response = await axios.post<ListResource<CommunityMember>>(
            `/communities/${slug}/members/${userId}/unban`,
            {},
        );
        return response.data.data;
    },

    transferOwnership: async (
        slug: string,
        targetUserId: number,
    ): Promise<{ message: string }> => {
        const response = await axios.post(`/communities/${slug}/transfer-ownership`, {
            target_user_id: targetUserId,
        });
        return response.data;
    },
};
