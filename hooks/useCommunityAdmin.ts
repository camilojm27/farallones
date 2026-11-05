import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CommunityAdminService } from '../services/CommunityAdminService';
import { communityKeys } from './useCommunity';
import { feedKeys } from './useFeed';
import type { CommunityRoleKey, CreateInvitePayload, VerifyApprovePayload } from '../types';

export const adminKeys = {
    joinRequests: (slug: string) => ['community-admin', slug, 'join-requests'] as const,
    invites: (slug: string) => ['community-admin', slug, 'invites'] as const,
    pendingVerifications: (slug: string) => ['community-admin', slug, 'pending-verifications'] as const,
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
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: ['events'] });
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

// ---- Member verification queue ----

export function usePendingVerifications(slug: string | undefined) {
    return useQuery({
        queryKey: slug
            ? adminKeys.pendingVerifications(slug)
            : ['community-admin', 'none', 'pending-verifications'],
        queryFn: () => CommunityAdminService.listPendingVerifications(slug as string),
        enabled: !!slug,
    });
}

export function useReviewVerification(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({
            userId,
            action,
            payload,
        }: {
            userId: number;
            action: 'approve' | 'reject';
            payload?: VerifyApprovePayload;
        }) =>
            action === 'approve'
                ? CommunityAdminService.approveVerification(slug, userId, payload)
                : CommunityAdminService.rejectVerification(slug, userId, payload?.review_note ?? undefined),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: adminKeys.pendingVerifications(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: ['events'] });
            qc.invalidateQueries({ queryKey: communityKeys.members(slug) });
        },
    });
}

// ---- Member management ----

export function useUpdateMemberRole(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ userId, roleKey }: { userId: number; roleKey: CommunityRoleKey }) =>
            CommunityAdminService.updateMemberRole(slug, userId, roleKey),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: communityKeys.members(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: ['events'] });
        },
    });
}

export function useRemoveMember(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (userId: number) => CommunityAdminService.removeMember(slug, userId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: communityKeys.members(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: ['events'] });
        },
    });
}

export function useBanMember(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ userId, action, reviewNote }: { userId: number; action: 'ban' | 'unban'; reviewNote?: string }) =>
            action === 'ban'
                ? CommunityAdminService.banMember(slug, userId, reviewNote)
                : CommunityAdminService.unbanMember(slug, userId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: communityKeys.members(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: ['events'] });
        },
    });
}

export function useTransferOwnership(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (targetUserId: number) =>
            CommunityAdminService.transferOwnership(slug, targetUserId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: communityKeys.members(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: feedKeys.all });
            qc.invalidateQueries({ queryKey: ['events'] });
        },
    });
}
