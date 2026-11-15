import type { TextStyle } from 'react-native';

/**
 * Font family names, exactly as `loadAppFonts()` registers them. With custom
 * fonts the weight lives in the family name, so a style picks a family and
 * never sets `fontWeight` on top (that makes the platform fake a bold).
 *
 * One family, IBM Plex (OFL), in two widths:
 * - IBM Plex Sans Condensed for what is read from afar: poster titles, the
 *   stamp, the day in a date block. Bold for the big moments, SemiBold for
 *   sheet titles and card posters. Once or twice a screen.
 * - IBM Plex Sans for everything else: 400 to read, 600 for field labels and
 *   row titles, 700 for buttons and emphasis.
 */
export const fonts = {
    /** IBM Plex Sans Condensed Bold. */
    display: 'IBMPlexSansCondensed_700Bold',
    /** IBM Plex Sans Condensed SemiBold. */
    displayCompact: 'IBMPlexSansCondensed_600SemiBold',
    regular: 'IBMPlexSans_400Regular',
    semibold: 'IBMPlexSans_600SemiBold',
    bold: 'IBMPlexSans_700Bold',
} as const;

export type FontFamily = (typeof fonts)[keyof typeof fonts];

/**
 * Display headlines stop growing at 1.3× the system text size so a poster
 * never breaks. Pass it as `maxFontSizeMultiplier` on display text.
 */
export const DISPLAY_MAX_FONT_SCALE = 1.3;

/** Kept for older call sites; prefer `textStyles` and `fonts`. */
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
    lineHeights: {
        tight: 1.2,
        normal: 1.5,
        relaxed: 1.75,
    },
} as const;

type TextPreset = Pick<TextStyle, 'fontFamily' | 'fontSize' | 'lineHeight' | 'letterSpacing'>;

/** Condensed headlines close up slightly at large sizes: −1 % of the size for Bold, −0.5 % for SemiBold. */
const tight = (size: number, ratio: number) => Math.round(-size * ratio * 100) / 100;

/**
 * The type scale (guide, section 4). Every preset fixes family, size and line
 * height together, so a screen asks for a role ("a poster title", "a row
 * title") rather than assembling numbers.
 *
 * - `display` / `heading*` — Plex Sans Condensed. Used once or twice a screen.
 * - `label*` — Plex Sans 600/700: buttons, row titles, field labels, chips.
 * - `paragraph*` — Plex Sans 400: reading text and descriptions.
 */
export const textStyles = {
    /** The day in the "My plans" header. */
    display: { fontFamily: fonts.display, fontSize: 60, lineHeight: 58, letterSpacing: tight(60, 0.01) },
    /** A full-screen poster title. */
    headingLarge: { fontFamily: fonts.display, fontSize: 42, lineHeight: 42, letterSpacing: tight(42, 0.01) },
    /** The question of a form step. */
    headingMedium: { fontFamily: fonts.display, fontSize: 36, lineHeight: 38, letterSpacing: tight(36, 0.01) },
    /** A poster title on a card. */
    headingSmall: { fontFamily: fonts.display, fontSize: 28, lineHeight: 30, letterSpacing: tight(28, 0.005) },
    /** A sheet title. */
    headingXSmall: { fontFamily: fonts.displayCompact, fontSize: 26, lineHeight: 28, letterSpacing: tight(26, 0.005) },

    /** Main button, section titles. */
    labelLarge: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
    /** Row title, a highlighted figure. */
    labelMedium: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20 },
    /** Field label, chips. */
    labelSmall: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18 },
    /** Tab labels, small counters. */
    labelXSmall: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16 },

    paragraphLarge: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 28 },
    /** Reading text. */
    paragraphMedium: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
    /** Supporting text. */
    paragraphSmall: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20 },
    /** Notes. */
    paragraphXSmall: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
} as const satisfies Record<string, TextPreset>;
