import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { InviteService } from '../services/InviteService';
import { communityKeys } from './useCommunity';

export const inviteKeys = {
    preview: (code: string) => ['invite', 'preview', code] as const,
};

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
        mutationFn: (code: string) => InviteService.consume(code),
        onSuccess: (result) => {
            qc.invalidateQueries({ queryKey: communityKeys.list() });
            qc.invalidateQueries({ queryKey: communityKeys.detail(result.community.slug) });
        },
    });
}
