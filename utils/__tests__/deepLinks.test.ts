import {
    WEB_ORIGIN,
    communityUrl,
    deepLinkPath,
    eventUrl,
    inviteUrl,
    loginWithReturnTo,
    resolveInitialRoute,
    sanitizeReturnTo,
} from '../deepLinks';

describe('deepLinks', () => {
    describe('URL builders', () => {
        it('builds shareable links on the web origin', () => {
            expect(communityUrl('club-andino')).toBe(`${WEB_ORIGIN}/c/club-andino`);
            expect(eventUrl('travesia')).toBe(`${WEB_ORIGIN}/e/travesia`);
            expect(inviteUrl('aBc123')).toBe(`${WEB_ORIGIN}/invite/aBc123`);
        });

        it('defaults to the interim domain without a trailing slash', () => {
            expect(WEB_ORIGIN).toBe('https://farallones.vestigio.tech');
        });
    });

    describe('deepLinkPath', () => {
        it('extracts the path from a universal / app link', () => {
            expect(deepLinkPath('https://farallones.vestigio.tech/c/club')).toBe('/c/club');
            expect(deepLinkPath('https://farallones.vestigio.tech/e/salida/')).toBe('/e/salida');
            expect(deepLinkPath('https://farallones.vestigio.tech/invite/aBc123?utm=wa')).toBe('/invite/aBc123');
        });

        it('extracts the path from the custom scheme', () => {
            expect(deepLinkPath('farallones://c/club')).toBe('/c/club');
            expect(deepLinkPath('farallones://invite/aBc123')).toBe('/invite/aBc123');
            expect(deepLinkPath('farallones:///e/salida')).toBe('/e/salida');
        });

        it('ignores anything that is not a shared-link route', () => {
            expect(deepLinkPath(null)).toBeNull();
            expect(deepLinkPath('')).toBeNull();
            expect(deepLinkPath('farallones://')).toBeNull();
            expect(deepLinkPath('exp://192.168.1.7:8081')).toBeNull();
            expect(deepLinkPath('https://farallones.vestigio.tech/')).toBeNull();
            expect(deepLinkPath('https://farallones.vestigio.tech/c/')).toBeNull();
            expect(deepLinkPath('https://farallones.vestigio.tech/c/a/b')).toBeNull();
            expect(deepLinkPath('https://farallones.vestigio.tech/settings')).toBeNull();
            expect(deepLinkPath('not a url')).toBeNull();
            expect(deepLinkPath('https://another.example/c/club')).toBeNull();
            expect(deepLinkPath('https://farallones.vestigio.tech.evil.example/c/club')).toBeNull();
            expect(deepLinkPath('another-app://c/club')).toBeNull();
            expect(deepLinkPath('https://[invalid/c/club')).toBeNull();
            expect(deepLinkPath('https://user@farallones.vestigio.tech/c/club')).toBeNull();
        });
    });

    describe('sanitizeReturnTo', () => {
        it('accepts in-app paths', () => {
            expect(sanitizeReturnTo('/invite/aBc123')).toBe('/invite/aBc123');
            expect(sanitizeReturnTo(['/c/club', '/e/x'])).toBe('/c/club');
        });

        it('rejects other origins and empty values', () => {
            expect(sanitizeReturnTo('//evil.com')).toBeNull();
            expect(sanitizeReturnTo('/\\evil.com')).toBeNull();
            expect(sanitizeReturnTo('https://evil.com')).toBeNull();
            expect(sanitizeReturnTo('')).toBeNull();
            expect(sanitizeReturnTo(undefined)).toBeNull();
            expect(sanitizeReturnTo([])).toBeNull();
        });
    });

    describe('resolveInitialRoute', () => {
        it('falls back to the default screens without a deep link', () => {
            expect(resolveInitialRoute(null, true)).toBe('/(home)');
            expect(resolveInitialRoute(null, false)).toBe('/login');
            expect(resolveInitialRoute('exp://192.168.1.7:8081', false)).toBe('/login');
        });

        it('opens the link directly when signed in', () => {
            expect(resolveInitialRoute('https://farallones.vestigio.tech/c/club', true)).toBe('/c/club');
            expect(resolveInitialRoute('farallones://e/salida', true)).toBe('/e/salida');
        });

        it('opens the public invite preview without a session', () => {
            expect(resolveInitialRoute('https://farallones.vestigio.tech/invite/aBc123', false)).toBe('/invite/aBc123');
        });

        it('sends other links through login and back', () => {
            expect(resolveInitialRoute('https://farallones.vestigio.tech/c/club', false)).toBe(
                loginWithReturnTo('/c/club'),
            );
            expect(loginWithReturnTo('/c/club')).toBe('/login?returnTo=%2Fc%2Fclub');
        });
    });
});
