import React from 'react';
import { Text } from 'react-native';
import { Stack, router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { act, renderRouter } from 'expo-router/testing-library';
import { unstable_settings as tabStackSettings } from '../../app/(tabs)/(home,events,communities,profile)/_layout';

/**
 * The app's route shape with stub screens: four tabs, each its own stack,
 * sharing the community and event screens. Guards the two behaviors the
 * structure exists for: a detail screen opens inside the tab you are on (so
 * the tab bar stays), and a signed-in user can never go Back to login.
 */
const GROUP = '(tabs)/(home,events,communities,profile)';

function routes(signedIn: boolean) {
    return {
        _layout: () => (
            <Stack screenOptions={{ headerShown: false }}>
                <Stack.Protected guard={signedIn}>
                    <Stack.Screen name="(tabs)" />
                </Stack.Protected>
                <Stack.Protected guard={!signedIn}>
                    <Stack.Screen name="login" />
                </Stack.Protected>
            </Stack>
        ),
        login: () => <Text>LOGIN</Text>,
        '(tabs)/_layout': () => (
            <Tabs backBehavior="history">
                <Tabs.Screen name="(home)" />
                <Tabs.Screen name="(events)" />
                <Tabs.Screen name="(communities)" />
                <Tabs.Screen name="(profile)" />
            </Tabs>
        ),
        [`${GROUP}/_layout`]: { unstable_settings: tabStackSettings, default: () => <Stack /> },
        [`${GROUP}/index`]: () => <Text>HOME</Text>,
        [`${GROUP}/events`]: () => <Text>EVENTS</Text>,
        [`${GROUP}/communities`]: () => <Text>COMMUNITIES</Text>,
        [`${GROUP}/profile`]: () => <Text>PROFILE</Text>,
        [`${GROUP}/community/[slug]/index`]: () => <Text>COMMUNITY</Text>,
        [`${GROUP}/event/[slug]/index`]: () => <Text>EVENT</Text>,
    };
}

type NavState = { index?: number; routes: { name: string; state?: NavState }[] };

/** Route names from the root down along the focused path. */
function focusedPath(state: NavState | undefined): string[] {
    const names: string[] = [];
    let current = state;
    while (current) {
        const route = current.routes[current.index ?? current.routes.length - 1];
        names.push(route.name);
        current = route.state;
    }
    return names;
}

describe('navigation structure', () => {
    it('opens a community inside the current tab and Back returns to it', async () => {
        const app = await renderRouter(routes(true), { initialUrl: '/(home)' });

        await act(async () => {
            router.push('/community/senderistas');
        });
        expect(focusedPath(app.getRouterState() as NavState)).toContain('(home)');
        expect(app.getPathname()).toBe('/community/senderistas');

        await act(async () => {
            router.back();
        });
        expect(app.getPathname()).toBe('/');
    });

    it('keeps an event opened from the Events tab in that tab', async () => {
        const app = await renderRouter(routes(true), { initialUrl: '/(events)/events' });

        await act(async () => {
            router.push('/event/caminata');
        });
        expect(focusedPath(app.getRouterState() as NavState)).toEqual(
            expect.arrayContaining(['(events)', 'event/[slug]/index']),
        );
    });

    it('never leaves login underneath a signed-in session', async () => {
        await renderRouter(routes(true), { initialUrl: '/(home)' });
        expect(router.canGoBack()).toBe(false);
    });
});
