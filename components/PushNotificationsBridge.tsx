import { useCallback, useContext, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { usePathname, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { AuthContext } from '../context/AuthContext';
import { notificationKeys } from '../hooks/useNotifications';
import { eventKeys } from '../hooks/useEvent';
import { communityKeys } from '../hooks/useCommunity';
import { feedKeys } from '../hooks/useFeed';
import { FeedService } from '../services/FeedService';
import { NotificationService } from '../services/NotificationService';
import { hasActiveRegistration, offerPushIfHasPlans, pushHref, syncPushDevice, type PushData } from '../utils/pushNotifications';

/** The screen on display, read by the foreground handler (outside React). */
const navigation = { path: '/' };

/**
 * With the app open, a push refreshes the inbox and the badge instead of
 * interrupting; the banner is still shown unless the user is already looking
 * at the screen the push is about.
 */
Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
        const href = pushHref(notification.request.content.data as PushData);
        const alreadyHere = href !== '/notifications' && navigation.path === href;
        return {
            shouldShowBanner: !alreadyHere,
            shouldShowList: true,
            shouldPlaySound: !alreadyHere,
            shouldSetBadge: false,
        };
    },
});

/**
 * FARA-26 — connects push to the app: keeps the device registered, refreshes
 * data when a push arrives, and opens the right screen when one is tapped
 * (including from a cold start). A tap while signed out is remembered and
 * opened after login; the destination screen re-checks access itself.
 */
export function PushNotificationsBridge() {
    const { user } = useContext(AuthContext);
    const router = useRouter();
    const pathname = usePathname();
    const queryClient = useQueryClient();
    const pendingHref = useRef<string | null>(null);
    const signedIn = user !== null;

    useEffect(() => {
        navigation.path = pathname;
    }, [pathname]);

    useEffect(() => {
        if (Platform.OS === 'android') {
            void Notifications.setNotificationChannelAsync('default', {
                name: 'Farallones',
                importance: AndroidImportance.DEFAULT,
            });
        }
    }, []);

    // Register after login and on every return to the foreground. At sign-in,
    // someone with upcoming plans who has never answered the permission
    // (typically after a reinstall) gets the one-time offer again.
    useEffect(() => {
        if (!user) return;
        void syncPushDevice();
        queryClient
            .fetchQuery({ queryKey: feedKeys.all, queryFn: () => FeedService.getFeed() })
            .then((feed) => offerPushIfHasPlans(hasActiveRegistration(feed.upcoming_events)))
            .catch(() => undefined);
        const subscription = AppState.addEventListener('change', (state) => {
            if (state === 'active') void syncPushDevice();
        });
        return () => subscription.remove();
    }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    const signedInRef = useRef(signedIn);
    useEffect(() => {
        signedInRef.current = signedIn;
    }, [signedIn]);

    const open = useCallback(
        (response: Notifications.NotificationResponse) => {
            const data = response.notification.request.content.data as PushData;
            const href = pushHref(data);
            if (!signedInRef.current) {
                pendingHref.current = href;
                return;
            }
            if (data?.notification_id) {
                NotificationService.markRead(data.notification_id)
                    .then(() => queryClient.invalidateQueries({ queryKey: notificationKeys.all }))
                    .catch(() => undefined);
            }
            router.push(href as any);
        },
        [queryClient, router],
    );

    useEffect(() => {
        const received = Notifications.addNotificationReceivedListener((notification) => {
            void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
            const resource = (notification.request.content.data as PushData)?.resource;
            if (resource?.slug) {
                const key = resource.type === 'community' ? communityKeys.detail(resource.slug) : eventKeys.detail(resource.slug);
                void queryClient.invalidateQueries({ queryKey: key });
            }
        });
        const tapped = Notifications.addNotificationResponseReceivedListener(open);

        // Cold start: the push that launched the app. Deferred a tick so it
        // lands after the root layout's initial redirect.
        const timer = setTimeout(() => {
            const response = Notifications.getLastNotificationResponse();
            if (response) {
                Notifications.clearLastNotificationResponse();
                open(response);
            }
        }, 0);

        return () => {
            clearTimeout(timer);
            received.remove();
            tapped.remove();
        };
    }, [open, queryClient]);

    // A tap that needed login opens once the user is back.
    useEffect(() => {
        if (signedIn && pendingHref.current) {
            const href = pendingHref.current;
            pendingHref.current = null;
            router.push(href as any);
        }
    }, [signedIn, router]);

    return null;
}
