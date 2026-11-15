/**
 * Semantic design tokens for «Cartel y sello» (docs/guia-de-estilo.md).
 *
 * There is one look, in a light and a dark mode. Four brand colors never
 * change — Montaña (#6B4C9A), Alba (#F5B800), Ají (#FF6B6B) and the Noche
 * family built on #1A1226 — and what defines the style is the role each one
 * plays: Noche anchors tab headers and the ticket bar, Alba is the single
 * main action or featured date on a screen, Ají is the "going" stamp and
 * whatever is live, Montaña marks selection, focus and taken seats.
 *
 * Screens never reference a color by value or by its poetic name; they ask
 * for the role (`brand`, `action`, `spice`, `night`…). Every new role lands
 * in both modes at once and passes the contrast tests in `theme/__tests__/`.
 */

export const light = {
    // Paper. The page is a faint violet white; rows, cards and sheets sit on
    // pure white and are separated by a 1px border, not a shadow.
    background: '#FBFAFD',
    surface: '#FFFFFF',
    surfaceMuted: '#EFEBF7',

    // Noche: tab headers, the "already going" ground, anything printed dark.
    night: '#1A1226',
    nightRaised: '#2A1D40',
    onNight: '#FFFFFF',
    onNightMuted: '#CFC3E6',
    // Controls printed on Noche: a translucent white disc and its rim.
    nightOverlay: 'rgba(255, 255, 255, 0.10)',
    nightOverlayBorder: 'rgba(255, 255, 255, 0.22)',

    // The inverse surface: the ticket bar and the active tab.
    inverseSurface: '#1A1226',
    onInverseSurface: '#FFFFFF',
    onInverseSurfaceMuted: '#CFC3E6',

    // Text.
    textPrimary: '#16131F',
    textSecondary: '#55526A',
    textMuted: '#6C6880',
    textInverse: '#FFFFFF',

    // Montaña: selection, focus, taken seats. Too light for text on paper,
    // so colored text uses `brandStrong`.
    brand: '#6B4C9A',
    brandStrong: '#55397E',
    brandSubtle: 'rgba(107, 76, 154, 0.08)',
    brandSubtleStrong: 'rgba(107, 76, 154, 0.18)',
    onBrand: '#FFFFFF',

    // Alba: the main action and the featured date. Text on it is always Noche.
    action: '#F5B800',
    actionSubtle: 'rgba(245, 184, 0, 0.15)',
    onAction: '#1A1226',

    // Ají: the "going" stamp and what asks for attention today. Not an error.
    spice: '#FF6B6B',
    onSpice: '#1A1226',
    /** The pending stamp: Montaña in both modes, as posters are. */
    stampPending: '#6B4C9A',
    onStampPending: '#FFFFFF',

    // Highlight (small signals). Alba as well.
    highlight: '#F5B800',
    highlightSubtle: 'rgba(245, 184, 0, 0.15)',
    onHighlight: '#1A1226',

    // Semantic. Each role is three tokens, and they are not interchangeable:
    // the plain token paints borders and accent rules, `*Subtle` fills a
    // surface, and `*Text` is the only one legible as foreground over that
    // fill. Errors are red, never Ají.
    success: '#5A8C6F',
    successSubtle: 'rgba(90, 140, 111, 0.12)',
    successText: '#2F5A43',
    danger: '#C23535',
    dangerSubtle: 'rgba(194, 53, 53, 0.08)',
    dangerText: '#C23535',
    warning: '#F5B800',
    warningSubtle: 'rgba(245, 184, 0, 0.15)',
    warningText: '#7A6322',

    // Borders.
    border: '#E4DFEE',
    borderStrong: '#C9C1DA',
    borderOnBrand: 'rgba(255, 255, 255, 0.45)',

    // Seats: one mark per person.
    seatFilled: '#6B4C9A',
    seatEmpty: '#DDD5EC',

    // Overlays. Veils and scrims are Noche, not black.
    scrim: 'rgba(26, 18, 38, 0.5)',
    overlayOnImage: 'rgba(26, 18, 38, 0.35)',
    onImage: '#FFFFFF',
    onImageMuted: 'rgba(255, 255, 255, 0.85)',
    // The one gradient allowed: the veil under a photo poster's title.
    imageVeilClear: 'rgba(26, 18, 38, 0)',
    imageVeilMid: 'rgba(26, 18, 38, 0.45)',
    imageVeilDeep: 'rgba(26, 18, 38, 0.82)',
    // A translucent chip printed on a photo.
    chipOnImage: 'rgba(255, 255, 255, 0.18)',
    chipOnImageBorder: 'rgba(255, 255, 255, 0.35)',

    // Elevation, for what floats only.
    shadow: '#1A1226',

    // Tab bar. The open tab is a Noche pill (Alba in the dark); labels and
    // idle icons sit on the bar. On iOS the bar itself is glass, so
    // `tabBarBackground` is the Android bar and the solid fallback.
    tabBarBackground: '#EFEBF7',
    tabBarActive: '#16131F',
    tabBarInactive: '#55526A',
    tabActiveBackground: '#1A1226',
    onTabActive: '#FFFFFF',

    // Inputs: white field, 1.5px strong border, 2px Montaña on focus.
    inputBackground: '#FFFFFF',
    inputPlaceholder: '#6C6880',
    inputBorder: '#C9C1DA',
    inputBorderFocused: '#6B4C9A',

    // Loading placeholders.
    skeleton: '#ECE7F4',
};

export type ThemeTokens = typeof light;

export const dark: ThemeTokens = {
    // The page is darker than Noche and surfaces rise toward violet; there
    // are no neutral grays.
    background: '#120C1C',
    surface: '#1F162E',
    surfaceMuted: '#2A1D40',

    night: '#120C1C',
    nightRaised: '#2A1D40',
    onNight: '#FFFFFF',
    onNightMuted: '#CFC3E6',
    nightOverlay: 'rgba(255, 255, 255, 0.08)',
    nightOverlayBorder: 'rgba(255, 255, 255, 0.18)',

    // Inverted so the ticket bar still stands out: light Bruma on dark.
    inverseSurface: '#EFEBF7',
    onInverseSurface: '#1A1226',
    onInverseSurfaceMuted: '#55526A',

    textPrimary: '#F4F2F8',
    textSecondary: '#B3AFC2',
    textMuted: '#968FAB',
    textInverse: '#120C1C',

    brand: '#A68BDB',
    brandStrong: '#BBA5E6',
    brandSubtle: 'rgba(166, 139, 219, 0.14)',
    brandSubtleStrong: 'rgba(166, 139, 219, 0.28)',
    onBrand: '#120C1C',

    // Alba and Ají do not change in the dark.
    action: '#F5B800',
    actionSubtle: 'rgba(245, 184, 0, 0.16)',
    onAction: '#1A1226',

    spice: '#FF6B6B',
    onSpice: '#1A1226',
    /** The pending stamp: Montaña in both modes, as posters are. */
    stampPending: '#6B4C9A',
    onStampPending: '#FFFFFF',

    highlight: '#F5B800',
    highlightSubtle: 'rgba(245, 184, 0, 0.16)',
    onHighlight: '#1A1226',

    success: '#7BB393',
    successSubtle: 'rgba(123, 179, 147, 0.16)',
    successText: '#86BE9E',
    danger: '#FF8A8A',
    dangerSubtle: 'rgba(255, 138, 138, 0.14)',
    dangerText: '#FF8A8A',
    warning: '#F5B800',
    warningSubtle: 'rgba(245, 184, 0, 0.16)',
    warningText: '#F5B800',

    border: '#3A2C55',
    borderStrong: '#5A4A78',
    borderOnBrand: 'rgba(255, 255, 255, 0.30)',

    seatFilled: '#A68BDB',
    seatEmpty: '#3A2C55',

    scrim: 'rgba(0, 0, 0, 0.6)',
    overlayOnImage: 'rgba(18, 12, 28, 0.45)',
    onImage: '#FFFFFF',
    onImageMuted: 'rgba(255, 255, 255, 0.80)',
    imageVeilClear: 'rgba(18, 12, 28, 0)',
    imageVeilMid: 'rgba(18, 12, 28, 0.5)',
    imageVeilDeep: 'rgba(18, 12, 28, 0.86)',
    chipOnImage: 'rgba(255, 255, 255, 0.18)',
    chipOnImageBorder: 'rgba(255, 255, 255, 0.35)',

    shadow: '#000000',

    // The active tab turns Alba in the dark (guide, section 9).
    tabBarBackground: '#1F162E',
    tabBarActive: '#F4F2F8',
    tabBarInactive: '#B3AFC2',
    tabActiveBackground: '#F5B800',
    onTabActive: '#1A1226',

    inputBackground: '#1F162E',
    inputPlaceholder: '#968FAB',
    inputBorder: '#5A4A78',
    inputBorderFocused: '#A68BDB',

    skeleton: '#2A1D40',
};

export type ResolvedMode = 'light' | 'dark';

export const themes: Record<ResolvedMode, ThemeTokens> = { light, dark };

export const defaultTokens = light;

/**
 * The generated cover (guide, section 6). Posters look the same in light and
 * dark, so these are fixed values rather than per-mode roles: three skies in
 * the brand colors, and the ridge in three layers of Montaña fading to Noche.
 */
export const posterArt = {
    skies: {
        action: { sky: '#F5B800', sun: '#FFDD6B' },
        spice: { sky: '#FF6B6B', sun: '#FFB3A6' },
        brand: { sky: '#CFC3E6', sun: '#F1EAFB' },
    },
    ridgeFar: '#8E6CC0',
    ridgeMid: '#6B4C9A',
    ridgeNear: '#2A1D40',
} as const;
