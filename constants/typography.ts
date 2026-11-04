import type { TextStyle } from 'react-native';

export const typography = {
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    '4xl': 32,
    '5xl': 36,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

type TextPreset = Pick<TextStyle, 'fontSize' | 'lineHeight' | 'fontWeight' | 'letterSpacing'>;

/**
 * The type scale, modeled on Uber's Base. Every preset fixes size, line
 * height and weight together, so a screen asks for a role ("a section
 * heading", "a list row title") rather than assembling numbers.
 *
 * - `display` / `heading*` — bold, tightly tracked, used once or twice a screen.
 * - `label*` — semibold UI text: buttons, list titles, tabs, chips.
 * - `paragraph*` — regular reading text and descriptions.
 */
export const textStyles = {
  display: { fontSize: 36, lineHeight: 44, fontWeight: '700', letterSpacing: -0.8 },
  headingLarge: { fontSize: 32, lineHeight: 40, fontWeight: '700', letterSpacing: -0.6 },
  headingMedium: { fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: -0.5 },
  headingSmall: { fontSize: 24, lineHeight: 32, fontWeight: '700', letterSpacing: -0.3 },
  headingXSmall: { fontSize: 20, lineHeight: 28, fontWeight: '700', letterSpacing: -0.2 },

  labelLarge: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  labelMedium: { fontSize: 16, lineHeight: 20, fontWeight: '600' },
  labelSmall: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  labelXSmall: { fontSize: 12, lineHeight: 16, fontWeight: '600' },

  paragraphLarge: { fontSize: 18, lineHeight: 28, fontWeight: '400' },
  paragraphMedium: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  paragraphSmall: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  paragraphXSmall: { fontSize: 12, lineHeight: 18, fontWeight: '400' },
} as const satisfies Record<string, TextPreset>;
