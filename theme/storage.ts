import AsyncStorage from '@react-native-async-storage/async-storage';

export const MODES = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof MODES)[number];

export type ThemePreference = {
    mode: ThemeMode;
};

export const DEFAULT_PREFERENCE: ThemePreference = {
    mode: 'system',
};

const MODE_KEY = 'app.theme.mode';

/**
 * Older builds also stored a palette choice under `app.theme.palette`. There
 * is a single look now, so that entry is simply never read; it is harmless
 * if it lingers on a device.
 */

export function normalizeMode(value: string | null | undefined): ThemeMode | null {
    return MODES.includes(value as ThemeMode) ? (value as ThemeMode) : null;
}

/**
 * Reads the stored preference. Any failure or unrecognized value falls back
 * to the default, so a corrupted entry never blocks startup.
 */
export async function loadThemePreference(): Promise<ThemePreference> {
    try {
        const stored = await AsyncStorage.getItem(MODE_KEY);

        return { mode: normalizeMode(stored) ?? DEFAULT_PREFERENCE.mode };
    } catch {
        return DEFAULT_PREFERENCE;
    }
}

/** Persists the preference. Failures are non-fatal. */
export async function saveThemePreference(preference: Partial<ThemePreference>): Promise<void> {
    try {
        if (preference.mode) {
            await AsyncStorage.setItem(MODE_KEY, preference.mode);
        }
    } catch {
        // A preference that fails to persist still applies for this session.
    }
}
