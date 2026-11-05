import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FieldRequirementService } from '../services/FieldRequirementService';
import { ProfileDataService } from '../services/ProfileDataService';
import { communityKeys } from './useCommunity';
import { eventKeys } from './useEvent';
import type { FieldRequirementPayload, FieldRequirementScope } from '../types';

export const fieldRequirementKeys = {
    list: (scope: FieldRequirementScope, slug: string) =>
        ['field-requirements', scope, slug] as const,
    catalog: ['profile-fields-catalog'] as const,
};

export function useFieldRequirements(scope: FieldRequirementScope, slug: string | undefined) {
    return useQuery({
        queryKey: slug ? fieldRequirementKeys.list(scope, slug) : ['field-requirements', scope, 'none'],
        queryFn: () => FieldRequirementService.list(scope, slug as string),
        enabled: !!slug,
    });
}

/**
 * Global profile field catalog (`GET /profile-fields`), used as the source of
 * options when adding a requirement.
 */
export function useProfileFieldCatalog() {
    return useQuery({
        queryKey: fieldRequirementKeys.catalog,
        queryFn: () => ProfileDataService.listFields(),
        staleTime: 5 * 60 * 1000,
    });
}

export function useAddFieldRequirement(scope: FieldRequirementScope, slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: FieldRequirementPayload) =>
            FieldRequirementService.create(scope, slug, payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: fieldRequirementKeys.list(scope, slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.all });
        },
    });
}

export function useUpdateFieldRequirement(scope: FieldRequirementScope, slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, ...payload }: FieldRequirementPayload & { id: number }) =>
            FieldRequirementService.update(scope, slug, id, payload),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: fieldRequirementKeys.list(scope, slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.all });
        },
    });
}

export function useDeleteFieldRequirement(scope: FieldRequirementScope, slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => FieldRequirementService.remove(scope, slug, id),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: fieldRequirementKeys.list(scope, slug) });
            qc.invalidateQueries({ queryKey: communityKeys.all });
            qc.invalidateQueries({ queryKey: eventKeys.all });
        },
    });
}
