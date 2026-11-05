import axios from '../utils/axios';
import type { InviteConsumeResult, InvitePreview } from '../types';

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

    consume: async (code: string): Promise<InviteConsumeResult> => {
        const response = await axios.post<SingleResource<InviteConsumeResult>>(
            `/invites/${InviteService.normalizeCode(code)}/consume`,
            {},
        );
        return response.data.data;
    },
};
