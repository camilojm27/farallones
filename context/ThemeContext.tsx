import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import {
    DEFAULT_PREFERENCE,
    loadThemePreference,
    resolveMode,
    saveThemePreference,
    themes,
    type ResolvedMode,
    type ThemeMode,
    type ThemePreference,
    type ThemeTokens,
} from '../theme';

export type ThemeContextValue = {
    tokens: ThemeTokens;
    mode: ThemeMode;
    resolvedMode: ResolvedMode;
    isDark: boolean;
    setMode: (mode: ThemeMode) => Promise<void>;
};

export const ThemeContext = createContext<ThemeContextValue>({
    tokens: themes.light,
    mode: DEFAULT_PREFERENCE.mode,
    resolvedMode: 'light',
    isDark: false,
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
            tokens: themes[resolvedMode],
            mode: current.mode,
            resolvedMode,
            isDark: resolvedMode === 'dark',
            setMode,
        };
    }, [preference, systemScheme, setMode]);

    // Render nothing until the stored preference is known — the native splash
    // covers these milliseconds and the app never flashes the wrong theme.
    if (!preference) {
        return null;
    }

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
