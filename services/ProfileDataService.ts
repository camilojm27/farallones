import axios from '../utils/axios';
import type { ProfileDataResponse, ProfileFieldDefinition } from '../types';

interface SingleResource<T> {
    data: T;
}

export const ProfileDataService = {
    get: async (): Promise<ProfileDataResponse> => {
        const response = await axios.get<ProfileDataResponse>('/me/profile-data');
        return response.data;
    },

    update: async (payload: Record<string, unknown>): Promise<ProfileDataResponse> => {
        const response = await axios.put<ProfileDataResponse>('/me/profile-data', payload);
        return response.data;
    },

    deleteField: async (fieldKey: string): Promise<void> => {
        await axios.delete(`/me/profile-data/${fieldKey}`);
    },

    listFields: async (): Promise<ProfileFieldDefinition[]> => {
        const response = await axios.get<SingleResource<ProfileFieldDefinition[]>>('/profile-fields');
        return response.data.data ?? [];
    },
};
