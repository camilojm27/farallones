import { typography } from '../constants/typography';

import type { ThemeTokens } from './tokens';

/** Maps our tokens onto the shape React Navigation expects. */
export function buildNavigationTheme(tokens: ThemeTokens, isDark: boolean) {
    return {
        dark: isDark,
        colors: {
            primary: tokens.brand,
            background: tokens.background,
            card: tokens.surface,
            text: tokens.textPrimary,
            border: tokens.border,
            notification: tokens.action,
        },
        fonts: {
            regular: {
                fontFamily: 'System',
                fontWeight: typography.weights.regular as '400',
            },
            medium: {
                fontFamily: 'System',
                fontWeight: typography.weights.medium as '500',
            },
            bold: {
                fontFamily: 'System',
                fontWeight: typography.weights.bold as '700',
            },
            heavy: {
                fontFamily: 'System',
                fontWeight: typography.weights.extrabold as '800',
            },
        },
    };
}
