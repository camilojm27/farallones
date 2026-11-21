import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { DeviceService } from '../../services/DeviceService';
import type { EventDetail } from '../../types';
import {
    getInstallationId,
    hasActiveRegistration,
    INSTALLATION_ID_KEY,
    offerPushAfterRegistration,
    offerPushIfHasPlans,
    PUSH_ASKED_KEY,
    pushHref,
    syncPushDevice,
} from '../pushNotifications';

jest.mock('@react-native-async-storage/async-storage', () =>
    jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-notifications', () => ({
    getPermissionsAsync: jest.fn(),
    requestPermissionsAsync: jest.fn(),
    getExpoPushTokenAsync: jest.fn(),
}));
jest.mock('expo-constants', () => ({
    __esModule: true,
    default: { expoConfig: { version: '1.2.3', extra: { eas: { projectId: 'proj-1' } } }, easConfig: null },
}));
jest.mock('../../services/DeviceService', () => ({ DeviceService: { register: jest.fn() } }));
jest.mock('../../utils/axios', () => ({ __esModule: true, default: {} }));
jest.mock('react-native', () => ({ Platform: { OS: 'ios' }, Alert: { alert: jest.fn() } }));
jest.mock('../../i18n', () => ({ __esModule: true, default: { t: (k: string) => k } }));

const perms = Notifications.getPermissionsAsync as jest.Mock;

beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
});

describe('installation id', () => {
    it('is generated once and reused across calls', async () => {
        const first = await getInstallationId();
        expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
        await expect(getInstallationId()).resolves.toBe(first);
        await expect(AsyncStorage.getItem(INSTALLATION_ID_KEY)).resolves.toBe(first);
    });
});

describe('syncPushDevice', () => {
    it('registers the token when permission is granted', async () => {
        perms.mockResolvedValue({ status: 'granted' });
        (Notifications.getExpoPushTokenAsync as jest.Mock).mockResolvedValue({ data: 'ExponentPushToken[x]' });

        await syncPushDevice();

        expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'proj-1' });
        expect(DeviceService.register).toHaveBeenCalledWith(expect.objectContaining({
            platform: 'ios',
            environment: 'development',
            permission: 'granted',
            project_id: 'proj-1',
            expo_token: 'ExponentPushToken[x]',
            app_version: '1.2.3',
        }));
    });

    it('reports a denied permission without asking or fetching a token', async () => {
        perms.mockResolvedValue({ status: 'denied' });

        await syncPushDevice();

        expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
        expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
        expect(DeviceService.register).toHaveBeenCalledWith(expect.objectContaining({ permission: 'denied', expo_token: null }));
    });

    it('still registers when the token cannot be obtained', async () => {
        perms.mockResolvedValue({ status: 'granted' });
        (Notifications.getExpoPushTokenAsync as jest.Mock).mockRejectedValue(new Error('simulator'));

        await syncPushDevice();

        expect(DeviceService.register).toHaveBeenCalledWith(expect.objectContaining({ permission: 'granted', expo_token: null }));
    });

    it('never throws when the backend is unreachable', async () => {
        perms.mockResolvedValue({ status: 'denied' });
        (DeviceService.register as jest.Mock).mockRejectedValue(new Error('offline'));

        await expect(syncPushDevice()).resolves.toBeUndefined();
    });
});

describe('offerPushAfterRegistration', () => {
    it('explains first and asks only once', async () => {
        perms.mockResolvedValue({ status: 'undetermined', canAskAgain: true });

        await offerPushAfterRegistration();
        await offerPushAfterRegistration();

        expect(Alert.alert).toHaveBeenCalledTimes(1);
        expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
        await expect(AsyncStorage.getItem(PUSH_ASKED_KEY)).resolves.toBe('1');

        const buttons = (Alert.alert as jest.Mock).mock.calls[0][2];
        perms.mockResolvedValue({ status: 'granted' });
        await buttons[1].onPress();
        expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    });

    it('offers on Android 13+, which reports a never-requested permission as denied', async () => {
        perms.mockResolvedValue({ status: 'denied', canAskAgain: true });

        await offerPushAfterRegistration();

        expect(Alert.alert).toHaveBeenCalledTimes(1);
    });

    it('stays quiet once the user already decided', async () => {
        perms.mockResolvedValue({ status: 'denied', canAskAgain: false });

        await offerPushAfterRegistration();

        expect(Alert.alert).not.toHaveBeenCalled();
    });
});

describe('offerPushIfHasPlans', () => {
    it('offers again after a reinstall when the user already has plans', async () => {
        // A reinstall wipes both the OS permission and the "asked" flag.
        perms.mockResolvedValue({ status: 'undetermined', canAskAgain: true });

        await offerPushIfHasPlans(true);

        expect(Alert.alert).toHaveBeenCalledTimes(1);
    });

    it('does not ask someone without plans', async () => {
        perms.mockResolvedValue({ status: 'undetermined', canAskAgain: true });

        await offerPushIfHasPlans(false);

        expect(Alert.alert).not.toHaveBeenCalled();
        expect(perms).not.toHaveBeenCalled();
    });

    it('shares the once-only flag with the offer after registering', async () => {
        perms.mockResolvedValue({ status: 'undetermined', canAskAgain: true });

        await offerPushAfterRegistration();
        await offerPushIfHasPlans(true);

        expect(Alert.alert).toHaveBeenCalledTimes(1);
    });

    it('stays quiet when the permission is already granted', async () => {
        perms.mockResolvedValue({ status: 'granted', canAskAgain: true });

        await offerPushIfHasPlans(true);

        expect(Alert.alert).not.toHaveBeenCalled();
    });
});

describe('hasActiveRegistration', () => {
    const withStatus = (status: string | null) => ({
        registration: status ? ({ status } as NonNullable<EventDetail['registration']>) : null,
    });

    it('counts going, maybe, pending approval and waitlist', () => {
        for (const status of ['going', 'maybe', 'pending_approval', 'waitlist']) {
            expect(hasActiveRegistration([withStatus(status)])).toBe(true);
        }
    });

    it('ignores community events the user never joined, or left', () => {
        expect(hasActiveRegistration([])).toBe(false);
        expect(hasActiveRegistration([withStatus(null), withStatus('not_going'), withStatus('cancelled_by_user'), withStatus('rejected')])).toBe(false);
    });
});

describe('pushHref', () => {
    it('opens the resource, or the inbox when there is none', () => {
        expect(pushHref({ resource: { type: 'event', slug: 'cerro' } })).toBe('/event/cerro');
        expect(pushHref({ resource: { type: 'event_transport', slug: 'cerro' } })).toBe('/event/cerro/transport');
        expect(pushHref({ notification_id: 'n1' })).toBe('/notifications');
        expect(pushHref(undefined)).toBe('/notifications');
    });
});
