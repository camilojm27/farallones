import AsyncStorage from '@react-native-async-storage/async-storage';

import { PALETTES, type PaletteName } from './tokens';

export const MODES = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof MODES)[number];

export type ThemePreference = {
    palette: PaletteName;
    mode: ThemeMode;
};

export const DEFAULT_PREFERENCE: ThemePreference = {
    palette: 'aventura',
    mode: 'system',
};

const PALETTE_KEY = 'app.theme.palette';
const MODE_KEY = 'app.theme.mode';

export function normalizePalette(value: string | null | undefined): PaletteName | null {
    return PALETTES.includes(value as PaletteName) ? (value as PaletteName) : null;
}

export function normalizeMode(value: string | null | undefined): ThemeMode | null {
    return MODES.includes(value as ThemeMode) ? (value as ThemeMode) : null;
}

/**
 * Reads the stored preference. Any failure or unrecognized value falls back
 * to the default for that key, so a corrupted entry never blocks startup.
 */
export async function loadThemePreference(): Promise<ThemePreference> {
    try {
        const entries = await AsyncStorage.multiGet([PALETTE_KEY, MODE_KEY]);
        const stored = Object.fromEntries(entries);

        return {
            palette: normalizePalette(stored[PALETTE_KEY]) ?? DEFAULT_PREFERENCE.palette,
            mode: normalizeMode(stored[MODE_KEY]) ?? DEFAULT_PREFERENCE.mode,
        };
    } catch {
        return DEFAULT_PREFERENCE;
    }
}

/** Persists whichever keys are provided. Failures are non-fatal. */
export async function saveThemePreference(preference: Partial<ThemePreference>): Promise<void> {
    try {
        if (preference.palette) {
            await AsyncStorage.setItem(PALETTE_KEY, preference.palette);
        }
        if (preference.mode) {
            await AsyncStorage.setItem(MODE_KEY, preference.mode);
        }
    } catch {
        // A preference that fails to persist still applies for this session.
    }
}
