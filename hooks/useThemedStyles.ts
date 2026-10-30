import { useMemo } from 'react';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import type { ThemeTokens } from '../theme';

import { useTheme } from './useTheme';

// React Native 0.88 removed `StyleSheet.NamedStyles` from the public types,
// so the named-style shape is declared here instead.
type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

type StyleFactory<T> = (tokens: ThemeTokens) => T;

/**
 * Styles are built once per (tokens, factory) pair and shared from there, so a
 * list of a hundred cards compiles one StyleSheet rather than a hundred.
 * The factory must live at module scope: an inline arrow gets a new identity on
 * every render and defeats the cache.
 */
const cache = new WeakMap<ThemeTokens, WeakMap<StyleFactory<unknown>, unknown>>();

export function useThemedStyles<T extends NamedStyles>(factory: StyleFactory<T>): T {
    const { tokens } = useTheme();

    return useMemo(() => {
        let byFactory = cache.get(tokens);

        if (!byFactory) {
            byFactory = new WeakMap();
            cache.set(tokens, byFactory);
        }

        let styles = byFactory.get(factory as StyleFactory<unknown>) as T | undefined;

        if (!styles) {
            styles = factory(tokens);
            byFactory.set(factory as StyleFactory<unknown>, styles);
        }

        return styles;
    }, [tokens, factory]);
}
