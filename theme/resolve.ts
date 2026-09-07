import type { ResolvedMode } from './tokens';
import type { ThemeMode } from './storage';

/** What `useColorScheme()` can hand us across platforms. */
export type SystemScheme = 'light' | 'dark' | 'unspecified' | null | undefined;

/**
 * Turns the user's mode preference into the mode actually rendered.
 * Anything other than an explicit "dark" from the system reads as light,
 * which covers the null and "unspecified" values some platforms return.
 */
export function resolveMode(mode: ThemeMode, systemScheme: SystemScheme): ResolvedMode {
    if (mode === 'system') {
        return systemScheme === 'dark' ? 'dark' : 'light';
    }

    return mode;
}
