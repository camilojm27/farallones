import { Alert, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import i18n from '../i18n';
import { DeviceService } from '../services/DeviceService';
import { notificationHref } from './notificationLinks';
import type { EventAttendeeStatus, EventDetail, NotificationResourceRef } from '../types';

/**
 * FARA-26 — push on the device side.
 *
 * - The installation id is generated once and survives logins, so the
 *   backend can move this phone between accounts instead of duplicating it.
 * - The OS permission is never requested on a bare launch. It is offered once,
 *   with an explanation, after the user signs up for an event, or at sign-in
 *   when they already have upcoming plans (e.g. after a reinstall). Declining
 *   never blocks anything.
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
export function offerPushAfterRegistration(): Promise<void> {
    return offerPushOnce();
}

/**
 * The same offer at sign-in, but only for someone who already has upcoming
 * plans. Reinstalling the app (or clearing its data) resets the OS permission
 * and the "asked" flag, and an already-registered user would otherwise never
 * see the question again until their next registration.
 */
export async function offerPushIfHasPlans(hasPlans: boolean): Promise<void> {
    if (!hasPlans) return;
    await offerPushOnce();
}

/** Registration states in which push is worth having: the event can still change for them. */
const ACTIVE_REGISTRATION_STATUSES: readonly EventAttendeeStatus[] = ['going', 'maybe', 'pending_approval', 'waitlist'];

/** Whether the viewer is signed up for any of these events (the feed also lists community events they are not). */
export function hasActiveRegistration(events: readonly Pick<EventDetail, 'registration'>[]): boolean {
    return events.some((event) => event.registration != null && ACTIVE_REGISTRATION_STATUSES.includes(event.registration.status));
}

async function offerPushOnce(): Promise<void> {
    if (!isNativePlatform(Platform.OS)) return;

    // Not `status === 'undetermined'`: on Android 13+ expo-notifications reports
    // 'denied' for a permission that was never requested (notifications are off
    // until granted). `canAskAgain` is what tells whether the system dialog can
    // still appear; on iOS it is false once the user said no.
    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    if (status === 'granted' || !canAskAgain || (await AsyncStorage.getItem(PUSH_ASKED_KEY))) {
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
