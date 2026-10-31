/**
 * Semantic design tokens.
 *
 * Screens and components never reference a color by its poetic name
 * (mountainPurple, dawnYellow…) — they ask for the role it plays
 * (brand, action, danger…). That indirection is what lets the app ship
 * two palettes: "Aventura", the warm outdoor identity, and "Sobrio", a
 * muted variant for professional and corporate audiences.
 */

export const aventuraLight = {
    // Surfaces
    background: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceMuted: '#F1F1F4',

    // Text
    textPrimary: '#3D3D5C',
    textSecondary: '#9CA3AF',
    textMuted: '#B8BCC6',
    textInverse: '#FFFFFF',

    // Brand
    brand: '#6B4C9A',
    brandStrong: '#55397E',
    brandSubtle: 'rgba(107, 76, 154, 0.10)',
    brandSubtleStrong: 'rgba(107, 76, 154, 0.25)',
    onBrand: '#FFFFFF',

    // Primary action (CTA)
    action: '#F5B800',
    actionSubtle: 'rgba(245, 184, 0, 0.15)',
    onAction: '#3D3D5C',

    // Highlight (small signals only)
    highlight: '#F5B800',
    highlightSubtle: 'rgba(245, 184, 0, 0.15)',
    onHighlight: '#3D3D5C',

    // Semantic. Each role is three tokens, and they are not interchangeable:
    // the plain token paints borders and accent rules, `*Subtle` fills a
    // surface, and `*Text` is the only one legible as foreground over that
    // fill. The plain tokens are chosen as accents and read at roughly 2.5:1,
    // which is why text never uses them.
    success: '#5A8C6F',
    successSubtle: 'rgba(90, 140, 111, 0.12)',
    successText: '#4C765E',
    danger: '#FF6B6B',
    dangerSubtle: 'rgba(255, 107, 107, 0.12)',
    dangerText: '#C63B3B',
    warning: '#F5B800',
    warningSubtle: 'rgba(245, 184, 0, 0.15)',
    warningText: '#856D26',

    // Borders
    border: '#E5E7EB',
    borderStrong: '#9CA3AF',
    borderOnBrand: 'rgba(250, 250, 250, 0.45)',

    // Overlays
    scrim: 'rgba(61, 61, 92, 0.5)',
    overlayOnImage: 'rgba(0, 0, 0, 0.35)',
    onImage: '#FFFFFF',
    onImageMuted: 'rgba(255, 255, 255, 0.85)',

    // Elevation
    shadow: '#3D3D5C',

    // Tab bar
    tabBarBackground: '#6B4C9A',
    tabBarActive: '#FFD166',
    tabBarInactive: '#C9B8E4',
    tabBarRidgeLine: 'rgba(250, 250, 250, 0.34)',
    tabBarRidgeHighlight: 'rgba(245, 184, 0, 0.55)',

    // Inputs
    inputBackground: '#FFFFFF',
    inputPlaceholder: '#9CA3AF',
    inputBorder: '#E5E7EB',
    inputBorderFocused: '#6B4C9A',

    // Loading placeholders
    skeleton: '#E5E7EB',
};

export type ThemeTokens = typeof aventuraLight;

export const aventuraDark: ThemeTokens = {
    background: '#15131F',
    surface: '#1F1B2E',
    surfaceMuted: '#2A2540',

    textPrimary: '#ECEAF3',
    textSecondary: '#A8A5B8',
    textMuted: '#6F6B82',
    textInverse: '#15131F',

    brand: '#8F73C7',
    brandStrong: '#A991D6',
    brandSubtle: 'rgba(143, 115, 199, 0.16)',
    brandSubtleStrong: 'rgba(143, 115, 199, 0.32)',
    onBrand: '#FFFFFF',

    action: '#FFC526',
    actionSubtle: 'rgba(255, 197, 38, 0.18)',
    onAction: '#1A1600',

    highlight: '#FFC526',
    highlightSubtle: 'rgba(255, 197, 38, 0.18)',
    onHighlight: '#1A1600',

    success: '#7BB393',
    successSubtle: 'rgba(123, 179, 147, 0.18)',
    successText: '#7BB393',
    danger: '#FF7B7B',
    dangerSubtle: 'rgba(255, 123, 123, 0.18)',
    dangerText: '#FF7B7B',
    warning: '#FFC526',
    warningSubtle: 'rgba(255, 197, 38, 0.18)',
    warningText: '#FFC526',

    border: '#332D47',
    borderStrong: '#4B4460',
    borderOnBrand: 'rgba(250, 250, 250, 0.30)',

    scrim: 'rgba(0, 0, 0, 0.6)',
    overlayOnImage: 'rgba(0, 0, 0, 0.45)',
    onImage: '#FFFFFF',
    onImageMuted: 'rgba(255, 255, 255, 0.80)',

    shadow: '#000000',

    tabBarBackground: '#2A2143',
    tabBarActive: '#FFC526',
    tabBarInactive: '#9A8FBC',
    tabBarRidgeLine: 'rgba(250, 250, 250, 0.22)',
    tabBarRidgeHighlight: 'rgba(255, 197, 38, 0.45)',

    inputBackground: '#1F1B2E',
    inputPlaceholder: '#6F6B82',
    inputBorder: '#332D47',
    inputBorderFocused: '#8F73C7',

    skeleton: '#2A2540',
};

export const sobrioLight: ThemeTokens = {
    background: '#F7F6FA',
    surface: '#FFFFFF',
    surfaceMuted: '#EEEBF4',

    textPrimary: '#2B2740',
    textSecondary: '#6E6A84',
    textMuted: '#A39FB5',
    textInverse: '#FFFFFF',

    brand: '#5B4788',
    brandStrong: '#47366C',
    brandSubtle: 'rgba(91, 71, 136, 0.10)',
    brandSubtleStrong: 'rgba(91, 71, 136, 0.22)',
    onBrand: '#FFFFFF',

    // In Sobrio the CTA is the brand itself — no coral anywhere.
    action: '#5B4788',
    actionSubtle: 'rgba(91, 71, 136, 0.10)',
    onAction: '#FFFFFF',

    highlight: '#B8912E',
    highlightSubtle: 'rgba(184, 145, 46, 0.14)',
    onHighlight: '#FFFFFF',

    success: '#4F7D63',
    successSubtle: 'rgba(79, 125, 99, 0.12)',
    successText: '#4A755D',
    danger: '#B84A4A',
    dangerSubtle: 'rgba(184, 74, 74, 0.10)',
    dangerText: '#B74848',
    warning: '#B8912E',
    warningSubtle: 'rgba(184, 145, 46, 0.14)',
    warningText: '#856A27',

    border: '#E3DFEC',
    borderStrong: '#B9B3CB',
    borderOnBrand: 'rgba(255, 255, 255, 0.35)',

    scrim: 'rgba(43, 39, 64, 0.5)',
    overlayOnImage: 'rgba(20, 16, 32, 0.4)',
    onImage: '#FFFFFF',
    onImageMuted: 'rgba(255, 255, 255, 0.85)',

    shadow: '#2B2740',

    tabBarBackground: '#FFFFFF',
    tabBarActive: '#5B4788',
    tabBarInactive: '#6E6A84',
    tabBarRidgeLine: 'rgba(91, 71, 136, 0.22)',
    tabBarRidgeHighlight: 'rgba(91, 71, 136, 0.35)',

    inputBackground: '#FFFFFF',
    inputPlaceholder: '#A39FB5',
    inputBorder: '#E3DFEC',
    inputBorderFocused: '#5B4788',

    skeleton: '#EEEBF4',
};

export const sobrioDark: ThemeTokens = {
    background: '#14121C',
    surface: '#1C1926',
    surfaceMuted: '#262234',

    textPrimary: '#E8E5F0',
    textSecondary: '#A6A1B8',
    textMuted: '#6C6880',
    textInverse: '#14121C',

    brand: '#8C78BF',
    brandStrong: '#A594D0',
    brandSubtle: 'rgba(140, 120, 191, 0.16)',
    brandSubtleStrong: 'rgba(140, 120, 191, 0.30)',
    onBrand: '#FFFFFF',

    action: '#8C78BF',
    actionSubtle: 'rgba(140, 120, 191, 0.16)',
    onAction: '#FFFFFF',

    highlight: '#C9A64E',
    highlightSubtle: 'rgba(201, 166, 78, 0.16)',
    onHighlight: '#14121C',

    success: '#7AA88F',
    successSubtle: 'rgba(122, 168, 143, 0.16)',
    successText: '#7AA88F',
    danger: '#D07070',
    dangerSubtle: 'rgba(208, 112, 112, 0.16)',
    dangerText: '#D37A7A',
    warning: '#C9A64E',
    warningSubtle: 'rgba(201, 166, 78, 0.16)',
    warningText: '#C9A64E',

    border: '#2E2A3D',
    borderStrong: '#474158',
    borderOnBrand: 'rgba(255, 255, 255, 0.22)',

    scrim: 'rgba(0, 0, 0, 0.6)',
    overlayOnImage: 'rgba(0, 0, 0, 0.5)',
    onImage: '#FFFFFF',
    onImageMuted: 'rgba(255, 255, 255, 0.80)',

    shadow: '#000000',

    tabBarBackground: '#1C1926',
    tabBarActive: '#A594D0',
    tabBarInactive: '#8B8699',
    tabBarRidgeLine: 'rgba(255, 255, 255, 0.16)',
    tabBarRidgeHighlight: 'rgba(255, 255, 255, 0.26)',

    inputBackground: '#1C1926',
    inputPlaceholder: '#6C6880',
    inputBorder: '#2E2A3D',
    inputBorderFocused: '#8C78BF',

    skeleton: '#262234',
};

export const PALETTES = ['aventura', 'sobrio'] as const;
export type PaletteName = (typeof PALETTES)[number];

export type ResolvedMode = 'light' | 'dark';

export const palettes: Record<PaletteName, Record<ResolvedMode, ThemeTokens>> = {
    aventura: { light: aventuraLight, dark: aventuraDark },
    sobrio: { light: sobrioLight, dark: sobrioDark },
};

export const defaultTokens = palettes.aventura.light;
