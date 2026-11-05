import axios from '../utils/axios';

export interface RegisterDevicePayload {
    installation_id: string;
    platform: 'ios' | 'android';
    environment: 'development' | 'production';
    permission: 'granted' | 'denied' | 'undetermined';
    project_id: string | null;
    expo_token: string | null;
    app_version: string | null;
}

export interface RegisteredDevice {
    id: number;
    installation_id: string;
    push_enabled: boolean;
}

/** FARA-26 — tells the backend where this installation can receive push. */
export const DeviceService = {
    register: async (payload: RegisterDevicePayload): Promise<RegisteredDevice> => {
        const response = await axios.post<{ data: RegisteredDevice }>('/me/devices', payload);
        return response.data.data;
    },
};
