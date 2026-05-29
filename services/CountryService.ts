import axios from '../utils/axios';
import type { Country } from '../types';

interface ListResource<T> {
    data: T;
}

export const CountryService = {
    list: async (): Promise<Country[]> => {
        const response = await axios.get<ListResource<Country[]>>('/countries');
        return response.data.data ?? [];
    },
};
