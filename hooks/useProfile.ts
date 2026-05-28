import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ProfileDataService } from '../services/ProfileDataService';
import { IdentityDocumentService, CreateIdentityDocumentPayload } from '../services/IdentityDocumentService';
import { VehicleService, VehiclePayload } from '../services/VehicleService';

export const profileKeys = {
    data: ['profile', 'data'] as const,
    identityDocuments: ['profile', 'identity-documents'] as const,
    vehicles: ['profile', 'vehicles'] as const,
};

export function useProfileData() {
    return useQuery({
        queryKey: profileKeys.data,
        queryFn: () => ProfileDataService.get(),
    });
}

export function useUpdateProfileData() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: Record<string, unknown>) => ProfileDataService.update(payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.data }),
    });
}

export function useDeleteProfileField() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (fieldKey: string) => ProfileDataService.deleteField(fieldKey),
        onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.data }),
    });
}

export function useIdentityDocuments() {
    return useQuery({
        queryKey: profileKeys.identityDocuments,
        queryFn: () => IdentityDocumentService.list(),
    });
}

export function useCreateIdentityDocument() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: CreateIdentityDocumentPayload) => IdentityDocumentService.create(payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.identityDocuments }),
    });
}

export function useDeleteIdentityDocument() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => IdentityDocumentService.remove(id),
        onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.identityDocuments }),
    });
}

export function useSetPrimaryIdentityDocument() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => IdentityDocumentService.update(id, { is_primary: true }),
        onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.identityDocuments }),
    });
}

export function useVehicles() {
    return useQuery({
        queryKey: profileKeys.vehicles,
        queryFn: () => VehicleService.list(),
    });
}

export function useCreateVehicle() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: VehiclePayload) => VehicleService.create(payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.vehicles }),
    });
}

export function useDeleteVehicle() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => VehicleService.remove(id),
        onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.vehicles }),
    });
}
