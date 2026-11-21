import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { InviteService } from '../services/InviteService';
import { communityKeys } from './useCommunity';
import { feedKeys } from './useFeed';

export const inviteKeys = {
    preview: (code: string) => ['invite', 'preview', code] as const,
    joinForm: (code: string) => ['invite', 'join-form', code] as const,
};

/** FARA-68 — only for a signed-in user; pass `enabled` once the preview loaded. */
export function useInviteJoinForm(code: string | undefined, enabled = true) {
    return useQuery({
        queryKey: code ? inviteKeys.joinForm(code) : ['invite', 'join-form', 'none'],
        queryFn: () => InviteService.joinForm(code as string),
        enabled: !!code && enabled,
        retry: false,
    });
}

export function useInvitePreview(code: string | undefined) {
    return useQuery({
        queryKey: code ? inviteKeys.preview(code) : ['invite', 'preview', 'none'],
        queryFn: () => InviteService.preview(code as string),
        enabled: !!code,
        retry: false,
    });
}

export function useConsumeInvite() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ code, ...payload }: { code: string; news_opt_in?: boolean; extra_data?: Record<string, unknown> }) =>
            InviteService.consume(code, payload),
        onSuccess: (result) => {
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: ['events'] });
            qc.invalidateQueries({ queryKey: communityKeys.detail(result.community.slug) });
        },
    });
}
