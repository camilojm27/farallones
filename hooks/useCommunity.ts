import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    CommunityService,
    type CreateCommunityPayload,
    type UpdateCommunityPayload,
} from '../services/CommunityService';
import type { CommunityJoinRequestPayload } from '../types';

export const communityKeys = {
    all: ['communities'] as const,
    list: () => [...communityKeys.all, 'list'] as const,
    detail: (slug: string) => [...communityKeys.all, 'detail', slug] as const,
    joinForm: (slug: string) => [...communityKeys.all, slug, 'join-form'] as const,
    members: (slug: string) => [...communityKeys.all, slug, 'members'] as const,
    events: (slug: string) => [...communityKeys.all, slug, 'events'] as const,
};

export function useCommunityList() {
    return useQuery({
        queryKey: communityKeys.list(),
        queryFn: CommunityService.listCommunities,
    });
}

export function useCommunity(slug: string | undefined) {
    return useQuery({
        queryKey: slug ? communityKeys.detail(slug) : ['communities', 'detail', 'none'],
        queryFn: () => CommunityService.getBySlug(slug as string),
        enabled: !!slug,
    });
}

export function useCommunityById(id: number | string | undefined) {
    const numericId = typeof id === 'string' ? Number(id) : id;
    return useQuery({
        queryKey: ['communities', 'byId', numericId],
        queryFn: () => CommunityService.getCommunityDetails(numericId!),
        enabled: !!numericId && !Number.isNaN(numericId),
    });
}

export function useCommunityMembers(slug: string | undefined) {
    return useQuery({
        queryKey: slug ? communityKeys.members(slug) : ['communities', 'none', 'members'],
        queryFn: () => CommunityService.listMembers(slug as string),
        enabled: !!slug,
    });
}

export function useCommunityJoinForm(slug: string | undefined) {
    return useQuery({
        queryKey: slug ? communityKeys.joinForm(slug) : ['communities', 'none', 'join-form'],
        queryFn: () => CommunityService.getJoinForm(slug as string),
        enabled: !!slug,
    });
}

export function useCommunityEvents(slug: string | undefined) {
    return useQuery({
        queryKey: slug ? communityKeys.events(slug) : ['communities', 'none', 'events'],
        queryFn: () => CommunityService.listUpcomingEvents(slug as string),
        enabled: !!slug,
    });
}

export function useCreateCommunity() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: CreateCommunityPayload) => CommunityService.create(payload),
        onSuccess: (community) => {
            qc.invalidateQueries({ queryKey: communityKeys.list() });
            qc.setQueryData(communityKeys.detail(community.slug), community);
        },
    });
}

export function useUpdateCommunity(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: UpdateCommunityPayload) => CommunityService.update(slug, payload),
        onSuccess: (community) => {
            qc.invalidateQueries({ queryKey: communityKeys.list() });
            qc.setQueryData(communityKeys.detail(community.slug), community);
            if (community.slug !== slug) {
                qc.invalidateQueries({ queryKey: communityKeys.detail(slug) });
            }
        },
    });
}

export function useJoinCommunity(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => CommunityService.join(slug),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: communityKeys.detail(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.list() });
        },
    });
}

export function useRequestJoinCommunity(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: CommunityJoinRequestPayload = {}) => CommunityService.requestJoin(slug, payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: communityKeys.detail(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.joinForm(slug) });
        },
    });
}

export function useLeaveCommunity(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: () => CommunityService.leave(slug),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: communityKeys.detail(slug) });
            qc.invalidateQueries({ queryKey: communityKeys.list() });
        },
    });
}
