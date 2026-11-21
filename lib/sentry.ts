import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';

/**
 * Error reporting. Off unless EXPO_PUBLIC_SENTRY_DSN is set, so local runs
 * and tests never report. No PII: the user is tagged by id only, and request
 * bodies, IP and email are never sent.
 */
const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const sentryEnabled = Boolean(dsn);

export function initSentry(): void {
    if (!dsn) return;
    Sentry.init({
        dsn,
        environment: __DEV__ ? 'development' : (process.env.EXPO_PUBLIC_SENTRY_ENVIRONMENT ?? 'production'),
        release: Constants.expoConfig?.version,
        sendDefaultPii: false,
        tracesSampleRate: 0.1,
    });
}

/** Ties reports to an account without sending who it is. */
export function setSentryUser(userId: number | string | null): void {
    if (!dsn) return;
    Sentry.setUser(userId === null ? null : { id: String(userId) });
}

export { Sentry };
