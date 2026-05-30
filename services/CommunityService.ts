import axios from '../utils/axios';
import type {
    Community,
    CommunityEvent,
    CommunityJoinFormResponse,
    CommunityJoinRequestPayload,
    CommunityMember,
    CommunityVisibility,
} from '../types';

export interface CreateCommunityPayload {
    name: string;
    description?: string | null;
    visibility?: CommunityVisibility;
    cover_image_url?: string | null;
    avatar_url?: string | null;
}

export interface UpdateCommunityPayload {
    name?: string;
    description?: string | null;
    visibility?: CommunityVisibility;
    cover_image_url?: string | null;
    avatar_url?: string | null;
}

interface SingleResource<T> {
    data: T;
}

interface PaginatedResource<T> {
    data: T[];
    meta?: { current_page: number; last_page: number; total: number };
}

export const CommunityService = {
    // ---------- Legacy (numeric id) — kept for backwards compatibility ----------
    getCommunities: async () => {
        const response = await axios.get('/communities');
        return response.data;
    },

    getCommunityDetails: async (id: number) => {
        const response = await axios.get(`/communities/${id}`);
        return response.data;
    },

    joinCommunity: async (id: number, customFields: any = {}) => {
        const response = await axios.post(`/communities/${id}/join`, { custom_fields: customFields });
        return response.data;
    },

    leaveCommunity: async (id: number) => {
        const response = await axios.post(`/communities/${id}/leave`, {});
        return response.data;
    },

    // ---------- Slug-based ----------
    listCommunities: async (): Promise<Community[]> => {
        const response = await axios.get<PaginatedResource<Community>>('/communities');
        return response.data.data ?? [];
    },

    getBySlug: async (slug: string): Promise<Community> => {
        const response = await axios.get<SingleResource<Community>>(`/communities/${slug}`);
        return response.data.data;
    },

    create: async (payload: CreateCommunityPayload): Promise<Community> => {
        const response = await axios.post<SingleResource<Community>>('/communities', payload);
        return response.data.data;
    },

    // Legacy entry point retained for older screens that send a free-form
    // payload (address, phone_number, etc.). Prefer `create` for new code.
    createCommunity: async (data: Record<string, unknown>) => {
        const response = await axios.post('/communities', data);
        return response.data;
    },

    update: async (slug: string, payload: UpdateCommunityPayload): Promise<Community> => {
        const response = await axios.patch<SingleResource<Community>>(
            `/communities/${slug}`,
            payload,
        );
        return response.data.data;
    },

    join: async (slug: string): Promise<{ message: string }> => {
        const response = await axios.post(`/communities/${slug}/join`, {});
        return response.data;
    },

    getJoinForm: async (slug: string): Promise<CommunityJoinFormResponse> => {
        const response = await axios.get<SingleResource<CommunityJoinFormResponse>>(
            `/communities/${slug}/join-form`,
        );
        return response.data.data;
    },

    requestJoin: async (slug: string, payload: CommunityJoinRequestPayload = {}) => {
        const response = await axios.post(`/communities/${slug}/join-requests`, {
            ...payload,
            extra_data: payload.extra_data ?? {},
            source: payload.source ?? 'mobile_app',
        });
        return response.data;
    },

    leave: async (slug: string): Promise<{ message: string }> => {
        const response = await axios.post(`/communities/${slug}/leave`, {});
        return response.data;
    },

    listMembers: async (
        slug: string,
        params: { search?: string; role_key?: string; status?: string } = {},
    ): Promise<CommunityMember[]> => {
        const response = await axios.get<PaginatedResource<CommunityMember>>(
            `/communities/${slug}/members`,
            { params },
        );
        return response.data.data ?? [];
    },

    listUpcomingEvents: async (slug: string): Promise<CommunityEvent[]> => {
        const response = await axios.get<PaginatedResource<CommunityEvent>>(
            `/communities/${slug}/events`,
        );
        const events = response.data.data ?? [];
        const now = Date.now();
        return events
            .filter((event) => !event.starts_at || new Date(event.starts_at).getTime() >= now)
            .sort(
                (a, b) =>
                    new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
            );
    },
};
