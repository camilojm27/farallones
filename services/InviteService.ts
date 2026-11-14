import axios from '../utils/axios';
import type { CommunityJoinFormResponse, InviteConsumeResult, InvitePreview } from '../types';

interface SingleResource<T> {
    data: T;
}

/**
 * Invite code redemption (FARA-14). `preview` is public; `consume` requires
 * an authenticated user. Codes are case-sensitive on the server (16 mixed-case
 * characters), so normalising only trims the whitespace a paste often brings.
 */
export const InviteService = {
    normalizeCode: (code: string): string => code.trim(),

    preview: async (code: string): Promise<InvitePreview> => {
        const response = await axios.get<SingleResource<InvitePreview>>(
            `/invites/${InviteService.normalizeCode(code)}`,
        );
        return response.data.data;
    },

    /** FARA-68 — the signed-in user's requirements for this invite (`already_satisfied` per field). */
    joinForm: async (code: string): Promise<CommunityJoinFormResponse> => {
        const response = await axios.get<SingleResource<CommunityJoinFormResponse>>(
            `/invites/${InviteService.normalizeCode(code)}/join-form`,
        );
        return response.data.data;
    },

    /**
     * `news_opt_in` (FARA-66) sets the new membership's "new events" opt-in;
     * `extra_data` (FARA-68) answers the community's requirements.
     */
    consume: async (
        code: string,
        payload: { news_opt_in?: boolean; extra_data?: Record<string, unknown> } = {},
    ): Promise<InviteConsumeResult> => {
        const response = await axios.post<SingleResource<InviteConsumeResult>>(
            `/invites/${InviteService.normalizeCode(code)}/consume`,
            payload,
        );
        return response.data.data;
    },
};
