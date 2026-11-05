import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import i18n from '../i18n';
import { DeviceService } from '../services/DeviceService';
import { notificationHref } from './notificationLinks';
import type { NotificationResourceRef } from '../types';

/**
 * FARA-26 — push on the device side.
 *
 * - The installation id is generated once and survives logins, so the
 *   backend can move this phone between accounts instead of duplicating it.
 * - The OS permission is never requested on launch: only `offerPushAfterRegistration`
 *   asks, once, with an explanation, after the user signs up for an event.
 *   Declining never blocks anything.
 * - Without an EAS project id (no `eas init` yet) the device still registers,
 *   just without a token.
 */

export const INSTALLATION_ID_KEY = 'app.installationId';
export const PUSH_ASKED_KEY = 'app.pushPermissionAsked';

function uuidV4(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
        const r = (Math.random() * 16) | 0;
        return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
}

export async function getInstallationId(): Promise<string> {
    const existing = await AsyncStorage.getItem(INSTALLATION_ID_KEY);
    if (existing) return existing;
    const created = uuidV4();
    await AsyncStorage.setItem(INSTALLATION_ID_KEY, created);
    return created;
}

export function easProjectId(): string | null {
    const fromConfig = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
    return fromConfig ?? Constants.easConfig?.projectId ?? process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? null;
}

function isNativePlatform(os: string): os is 'ios' | 'android' {
    return os === 'ios' || os === 'android';
}

/**
 * Reports this installation to the backend: after login and whenever the app
 * returns to the foreground (the permission or token may have changed in the
 * system settings). Failures are swallowed; the next foreground retries.
 */
export async function syncPushDevice(): Promise<void> {
    if (!isNativePlatform(Platform.OS)) return;

    try {
        const { status } = await Notifications.getPermissionsAsync();
        const projectId = easProjectId();
        let expoToken: string | null = null;
        if (status === 'granted' && projectId) {
            try {
                expoToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
            } catch {
                // Simulators and builds without push credentials have no token.
            }
        }

        await DeviceService.register({
            installation_id: await getInstallationId(),
            platform: Platform.OS,
            environment: __DEV__ ? 'development' : 'production',
            permission: status,
            project_id: projectId,
            expo_token: expoToken,
            app_version: Constants.expoConfig?.version ?? null,
        });
    } catch {
        // Offline or signed out mid-request: try again on the next foreground.
    }
}

/**
 * Asks for the OS permission once, explaining why, right after the user
 * registered for an event — the moment push is obviously useful.
 */
export async function offerPushAfterRegistration(): Promise<void> {
    if (!isNativePlatform(Platform.OS)) return;

    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    if (status !== 'undetermined' || !canAskAgain || (await AsyncStorage.getItem(PUSH_ASKED_KEY))) {
        return;
    }
    await AsyncStorage.setItem(PUSH_ASKED_KEY, '1');

    Alert.alert(i18n.t('notifications.permission.title'), i18n.t('notifications.permission.message'), [
        { text: i18n.t('notifications.permission.notNow'), style: 'cancel' },
        {
            text: i18n.t('notifications.permission.allow'),
            onPress: async () => {
                await Notifications.requestPermissionsAsync();
                await syncPushDevice();
            },
        },
    ]);
}

export interface PushData {
    notification_id?: string;
    resource?: Pick<NotificationResourceRef, 'type' | 'slug'>;
}

/** Where a tapped push goes: its resource, or the inbox when it has none (private communities). */
export function pushHref(data: PushData | undefined): string {
    const resource = data?.resource;
    const href = resource ? notificationHref({ type: resource.type, slug: resource.slug, id: 0 }) : null;
    return href ?? '/notifications';
}
