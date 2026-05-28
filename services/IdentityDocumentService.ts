import axios from '../utils/axios';
import type { IdentityDocument } from '../types';

interface SingleResource<T> {
    data: T;
}

export interface CreateIdentityDocumentPayload {
    country_code: string;
    document_type: string;
    document_number: string;
    is_primary?: boolean;
}

export const IdentityDocumentService = {
    list: async (): Promise<IdentityDocument[]> => {
        const response = await axios.get<SingleResource<IdentityDocument[]>>('/me/identity-documents');
        return response.data.data ?? [];
    },

    create: async (payload: CreateIdentityDocumentPayload): Promise<IdentityDocument> => {
        const response = await axios.post<IdentityDocument>('/me/identity-documents', payload);
        return response.data;
    },

    update: async (
        id: number,
        payload: Partial<CreateIdentityDocumentPayload>,
    ): Promise<IdentityDocument> => {
        const response = await axios.patch<IdentityDocument>(`/me/identity-documents/${id}`, payload);
        return response.data;
    },

    remove: async (id: number): Promise<void> => {
        await axios.delete(`/me/identity-documents/${id}`);
    },
};
