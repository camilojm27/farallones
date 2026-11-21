import { fonts } from '../constants/typography';

import type { ThemeTokens } from './tokens';

/**
 * Maps our tokens onto the shape React Navigation expects. The weight is in
 * the family name, so every entry stays at a plain '400' to keep the
 * platform from synthesizing a bold on top.
 */
export function buildNavigationTheme(tokens: ThemeTokens, isDark: boolean) {
    return {
        dark: isDark,
        colors: {
            primary: tokens.brand,
            background: tokens.background,
            card: tokens.surface,
            text: tokens.textPrimary,
            border: tokens.border,
            notification: tokens.spice,
        },
        fonts: {
            regular: { fontFamily: fonts.regular, fontWeight: '400' as const },
            medium: { fontFamily: fonts.semibold, fontWeight: '400' as const },
            bold: { fontFamily: fonts.bold, fontWeight: '400' as const },
            heavy: { fontFamily: fonts.bold, fontWeight: '400' as const },
        },
    };
}
