import { useQuery } from '@tanstack/react-query';
import { CountryService } from '../services/CountryService';
import { COUNTRIES } from '../constants/countries';
import type { Country } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Country catalog for the selector. Renders instantly from the bundled list
 * and refreshes from `GET /countries` in the background; falls back to the
 * bundled list when offline or on first launch.
 */
export function useCountries() {
    return useQuery<Country[]>({
        queryKey: ['countries'],
        queryFn: () => CountryService.list(),
        initialData: COUNTRIES,
        placeholderData: COUNTRIES,
        staleTime: DAY_MS,
        gcTime: 7 * DAY_MS,
    });
}
