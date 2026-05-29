import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CommunityAdminService } from '../services/CommunityAdminService';
import { communityKeys } from './useCommunity';
import type { CreateInvitePayload } from '../types';

export const adminKeys = {
    joinRequests: (slug: string) => ['community-admin', slug, 'join-requests'] as const,
    invites: (slug: string) => ['community-admin', slug, 'invites'] as const,
};

export function useJoinRequests(slug: string | undefined) {
    return useQuery({
        queryKey: slug ? adminKeys.joinRequests(slug) : ['community-admin', 'none', 'join-requests'],
        queryFn: () => CommunityAdminService.listJoinRequests(slug as string),
        enabled: !!slug,
    });
}

export function useReviewJoinRequest(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, action, reviewNote }: { id: number; action: 'approve' | 'reject'; reviewNote?: string }) =>
            action === 'approve'
                ? CommunityAdminService.approveJoinRequest(slug, id, reviewNote)
                : CommunityAdminService.rejectJoinRequest(slug, id, reviewNote),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: adminKeys.joinRequests(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.detail(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.members(slug) });
        },
    });
}

export function useInvites(slug: string | undefined) {
    return useQuery({
        queryKey: slug ? adminKeys.invites(slug) : ['community-admin', 'none', 'invites'],
        queryFn: () => CommunityAdminService.listInvites(slug as string),
        enabled: !!slug,
    });
}

export function useCreateInvite(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: CreateInvitePayload) => CommunityAdminService.createInvite(slug, payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.invites(slug) }),
    });
}

export function useRevokeInvite(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => CommunityAdminService.revokeInvite(slug, id),
        onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.invites(slug) }),
    });
}
