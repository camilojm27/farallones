/**
 * Deep links (FARA-24).
 *
 * Shared links live on the public web origin (`/c/{slug}`, `/e/{slug}`,
 * `/invite/{code}`). When the app is installed the OS opens them through
 * Universal Links / App Links; the custom `farallones://` scheme is the
 * fallback the web landing tries. Both forms resolve to the same in-app path.
 */

export const WEB_ORIGIN = (process.env.EXPO_PUBLIC_WEB_URL ?? 'https://farallones.vestigio.tech').replace(/\/+$/, '');

const DEEP_LINK_PATH = /^\/(c|e|invite)\/[^/?#]+$/;

export const communityUrl = (slug: string): string => `${WEB_ORIGIN}/c/${encodeURIComponent(slug)}`;

export const eventUrl = (slug: string): string => `${WEB_ORIGIN}/e/${encodeURIComponent(slug)}`;

export const inviteUrl = (code: string): string => `${WEB_ORIGIN}/invite/${encodeURIComponent(code)}`;

/**
 * Turns an incoming URL into an app path, or `null` when it is not one of the
 * shared-link routes. Accepts `https://host/c/x` and `farallones://c/x`.
 */
export function deepLinkPath(url: string | null | undefined): string | null {
    if (!url) {
        return null;
    }

    const match = url.match(/^[a-z][a-z0-9+.-]*:\/\/([^/?#]*)([^?#]*)/i);
    if (!match) {
        return null;
    }

    const [, authority, rest] = match;
    const isWeb = /^https?:/i.test(url);
    if (isWeb) {
        try {
            const incoming = new URL(url);
            if (incoming.origin !== new URL(WEB_ORIGIN).origin || incoming.username || incoming.password) {
                return null;
            }
        } catch {
            return null;
        }
    } else if (!/^farallones:\/\//i.test(url)) {
        return null;
    }
    // On the custom scheme the first segment parses as the host
    // (`farallones://c/x` → host `c`), so it belongs to the path.
    const path = (isWeb || !authority ? rest : `/${authority}${rest}`).replace(/\/+$/, '');

    return DEEP_LINK_PATH.test(path) ? path : null;
}

/**
 * Only same-app paths are allowed as a post-login destination, so a crafted
 * `returnTo` cannot send the user to another origin.
 */
export function sanitizeReturnTo(value: string | string[] | null | undefined): string | null {
    const candidate = Array.isArray(value) ? value[0] : value;
    if (!candidate || !candidate.startsWith('/') || candidate.startsWith('//') || candidate.includes('\\')) {
        return null;
    }
    return candidate;
}

export function loginWithReturnTo(path: string): string {
    return `/login?returnTo=${encodeURIComponent(path)}`;
}

/**
 * Where the app lands after bootstrap. A deep link wins over the default
 * screen; links that need a session go through login and come back.
 * The invite preview is public, so it opens even without a session.
 */
export function resolveInitialRoute(initialUrl: string | null | undefined, isAuthenticated: boolean): string {
    const path = deepLinkPath(initialUrl);

    if (path === null) {
        return isAuthenticated ? '/(home)' : '/login';
    }

    if (isAuthenticated || path.startsWith('/invite/')) {
        return path;
    }

    return loginWithReturnTo(path);
}
