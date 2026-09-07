import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import {
    chrome,
    DEFAULT_PREFERENCE,
    loadThemePreference,
    palettes,
    resolveMode,
    saveThemePreference,
    type Chrome,
    type PaletteName,
    type ResolvedMode,
    type ThemeMode,
    type ThemePreference,
    type ThemeTokens,
} from '../theme';

export type ThemeContextValue = {
    tokens: ThemeTokens;
    /** The form the palette gives the app's furniture, beyond color. */
    chrome: Chrome;
    palette: PaletteName;
    mode: ThemeMode;
    resolvedMode: ResolvedMode;
    isDark: boolean;
    setPalette: (palette: PaletteName) => Promise<void>;
    setMode: (mode: ThemeMode) => Promise<void>;
};

export const ThemeContext = createContext<ThemeContextValue>({
    tokens: palettes.aventura.light,
    chrome: chrome.aventura,
    palette: DEFAULT_PREFERENCE.palette,
    mode: DEFAULT_PREFERENCE.mode,
    resolvedMode: 'light',
    isDark: false,
    setPalette: async () => {},
    setMode: async () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const systemScheme = useColorScheme();
    const [preference, setPreference] = useState<ThemePreference | null>(null);

    useEffect(() => {
        let active = true;

        loadThemePreference().then((stored) => {
            if (active) {
                setPreference(stored);
            }
        });

        return () => {
            active = false;
        };
    }, []);

    const setPalette = useCallback(async (palette: PaletteName) => {
        setPreference((current) => ({ ...(current ?? DEFAULT_PREFERENCE), palette }));
        await saveThemePreference({ palette });
    }, []);

    const setMode = useCallback(async (mode: ThemeMode) => {
        setPreference((current) => ({ ...(current ?? DEFAULT_PREFERENCE), mode }));
        await saveThemePreference({ mode });
    }, []);

    const value = useMemo<ThemeContextValue>(() => {
        const current = preference ?? DEFAULT_PREFERENCE;
        const resolvedMode = resolveMode(current.mode, systemScheme);

        return {
            // Points straight at the module constant: a stable identity is what
            // makes the style cache in useThemedStyles work.
            tokens: palettes[current.palette][resolvedMode],
            chrome: chrome[current.palette],
            palette: current.palette,
            mode: current.mode,
            resolvedMode,
            isDark: resolvedMode === 'dark',
            setPalette,
            setMode,
        };
    }, [preference, systemScheme, setPalette, setMode]);

    // Render nothing until the stored preference is known — the native splash
    // covers these milliseconds and the app never flashes the wrong theme.
    if (!preference) {
        return null;
    }

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
