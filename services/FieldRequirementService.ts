import axios from '../utils/axios';
import type { FieldRequirement, FieldRequirementPayload, FieldRequirementScope } from '../types';

interface ListResource<T> {
    data: T;
}

function basePath(scope: FieldRequirementScope, slug: string): string {
    return scope === 'community'
        ? `/communities/${slug}/field-requirements`
        : `/events/${slug}/field-requirements`;
}

export const FieldRequirementService = {
    list: async (scope: FieldRequirementScope, slug: string): Promise<FieldRequirement[]> => {
        const response = await axios.get<ListResource<FieldRequirement[]>>(basePath(scope, slug));
        return response.data.data ?? [];
    },

    create: async (
        scope: FieldRequirementScope,
        slug: string,
        payload: FieldRequirementPayload,
    ): Promise<FieldRequirement> => {
        const response = await axios.post<ListResource<FieldRequirement>>(basePath(scope, slug), payload);
        return response.data.data;
    },

    update: async (
        scope: FieldRequirementScope,
        slug: string,
        id: number,
        payload: FieldRequirementPayload,
    ): Promise<FieldRequirement> => {
        const response = await axios.patch<ListResource<FieldRequirement>>(
            `${basePath(scope, slug)}/${id}`,
            payload,
        );
        return response.data.data;
    },

    remove: async (scope: FieldRequirementScope, slug: string, id: number): Promise<void> => {
        await axios.delete(`${basePath(scope, slug)}/${id}`);
    },
};
