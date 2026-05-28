import axios from '../utils/axios';
import type { UserVehicle, VehicleType } from '../types';

interface SingleResource<T> {
    data: T;
}

export interface VehiclePayload {
    plate: string;
    color?: string | null;
    vehicle_type: VehicleType | string;
    capacity: number;
    make?: string | null;
    model?: string | null;
    year?: number | null;
    notes?: string | null;
}

export const VehicleService = {
    list: async (): Promise<UserVehicle[]> => {
        const response = await axios.get<SingleResource<UserVehicle[]>>('/me/vehicles');
        return response.data.data ?? [];
    },

    create: async (payload: VehiclePayload): Promise<UserVehicle> => {
        const response = await axios.post<SingleResource<UserVehicle>>('/me/vehicles', payload);
        return response.data.data;
    },

    update: async (id: number, payload: Partial<VehiclePayload>): Promise<UserVehicle> => {
        const response = await axios.put<SingleResource<UserVehicle>>(`/me/vehicles/${id}`, payload);
        return response.data.data;
    },

    remove: async (id: number): Promise<void> => {
        await axios.delete(`/me/vehicles/${id}`);
    },
};
