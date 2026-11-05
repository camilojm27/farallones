import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { TransportService } from '../services/TransportService';
import type { OfferSeatPayload } from '../types';

export const transportKeys = {
    list: (slug: string) => ['transport', slug] as const,
};

export function useEventVehicles(slug: string | undefined) {
    return useQuery({
        queryKey: slug ? transportKeys.list(slug) : ['transport', 'none'],
        queryFn: () => TransportService.list(slug as string),
        enabled: !!slug,
    });
}

export function useOfferVehicle(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: OfferSeatPayload) => TransportService.offer(slug, payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: transportKeys.list(slug) }),
    });
}

export function useDeactivateOffer(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (offerId: number) => TransportService.deactivateOffer(slug, offerId),
        onSuccess: () => qc.invalidateQueries({ queryKey: transportKeys.list(slug) }),
    });
}

export function useTakeSeat(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (offerId: number) => TransportService.takeSeat(slug, offerId),
        onSuccess: () => qc.invalidateQueries({ queryKey: transportKeys.list(slug) }),
    });
}

export function useApproveSeat(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ offerId, seatId }: { offerId: number; seatId: number }) =>
            TransportService.approveSeat(slug, offerId, seatId),
        onSuccess: () => qc.invalidateQueries({ queryKey: transportKeys.list(slug) }),
    });
}

export function useCancelSeat(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ offerId, seatId }: { offerId: number; seatId: number }) =>
            TransportService.cancelSeat(slug, offerId, seatId),
        onSuccess: () => qc.invalidateQueries({ queryKey: transportKeys.list(slug) }),
    });
}

export function useUpdateOffer(slug: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ offerId, payload }: { offerId: number; payload: Partial<OfferSeatPayload> }) =>
            TransportService.updateOffer(slug, offerId, payload),
        onSuccess: () => qc.invalidateQueries({ queryKey: transportKeys.list(slug) }),
    });

}
