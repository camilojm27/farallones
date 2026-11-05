/**
 * Semantic design tokens.
 *
 * The structure follows Uber's Base design system — a monochrome foundation
 * (white page, flat grays, near-black ink) where color is an accent, not a
 * surface — and fills its color roles with Aventura's own hues.
 *
 * Screens and components never reference a color by its poetic name
 * (mountainPurple, dawnYellow…) — they ask for the role it plays
 * (brand, action, danger…). That indirection is what lets the app ship
 * two palettes: "Aventura", the warm outdoor identity, and "Sobrio", a
 * muted variant for professional and corporate audiences.
 */

export const aventuraLight = {
    // Surfaces. Base builds hierarchy out of a white page and one or two flat
    // grays, never out of shadows: a card is a gray fill or a hairline, and
    // elevation is reserved for things that actually float (sheets, toasts).
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceMuted: '#F3F2F6',

    // Text. Content is near-black ink with a trace of the mountain purple, so
    // the monochrome Base hierarchy still belongs to Aventura.
    textPrimary: '#16131F',
    textSecondary: '#55526A',
    textMuted: '#716E84',
    textInverse: '#FFFFFF',

    // Brand — the accent: selection, focus, links. Used sparingly.
    brand: '#6B4C9A',
    brandStrong: '#55397E',
    brandSubtle: 'rgba(107, 76, 154, 0.08)',
    brandSubtleStrong: 'rgba(107, 76, 154, 0.18)',
    onBrand: '#FFFFFF',

    // Primary action (CTA). Base's single bold button, in dawn yellow.
    action: '#F5B800',
    actionSubtle: 'rgba(245, 184, 0, 0.15)',
    onAction: '#16131F',

    // Highlight (small signals only)
    highlight: '#F5B800',
    highlightSubtle: 'rgba(245, 184, 0, 0.15)',
    onHighlight: '#16131F',

    // Semantic. Each role is three tokens, and they are not interchangeable:
    // the plain token paints borders and accent rules, `*Subtle` fills a
    // surface, and `*Text` is the only one legible as foreground over that
    // fill. The plain tokens are chosen as accents and read at roughly 2.5:1,
    // which is why text never uses them.
    success: '#5A8C6F',
    successSubtle: 'rgba(90, 140, 111, 0.12)',
    successText: '#3F6B52',
    danger: '#FF6B6B',
    dangerSubtle: 'rgba(255, 107, 107, 0.12)',
    dangerText: '#C23535',
    warning: '#F5B800',
    warningSubtle: 'rgba(245, 184, 0, 0.15)',
    warningText: '#7A6322',

    // Borders
    border: '#E8E6EE',
    borderStrong: '#C9C6D3',
    borderOnBrand: 'rgba(255, 255, 255, 0.45)',

    // Overlays
    scrim: 'rgba(22, 19, 31, 0.5)',
    overlayOnImage: 'rgba(0, 0, 0, 0.35)',
    onImage: '#FFFFFF',
    onImageMuted: 'rgba(255, 255, 255, 0.85)',

    // Elevation
    shadow: '#000000',

    // Tab bar — Base's anchored white bar; the open tab takes the brand.
    tabBarBackground: '#FFFFFF',
    tabBarActive: '#6B4C9A',
    tabBarInactive: '#6E6B80',

    // Inputs. Base inputs are filled, borderless, and gain a 2px rule on focus.
    inputBackground: '#F3F2F6',
    inputPlaceholder: '#716E84',
    inputBorder: '#F3F2F6',
    inputBorderFocused: '#6B4C9A',

    // Loading placeholders
    skeleton: '#ECEAF1',
};

export type ThemeTokens = typeof aventuraLight;

export const aventuraDark: ThemeTokens = {
    background: '#0E0C14',
    surface: '#18151F',
    surfaceMuted: '#24212D',

    textPrimary: '#F4F2F8',
    textSecondary: '#B3AFC2',
    textMuted: '#8C889C',
    textInverse: '#0E0C14',

    brand: '#A68BDB',
    brandStrong: '#BBA5E6',
    brandSubtle: 'rgba(166, 139, 219, 0.14)',
    brandSubtleStrong: 'rgba(166, 139, 219, 0.28)',
    onBrand: '#0E0C14',

    action: '#FFC526',
    actionSubtle: 'rgba(255, 197, 38, 0.16)',
    onAction: '#16131F',

    highlight: '#FFC526',
    highlightSubtle: 'rgba(255, 197, 38, 0.16)',
    onHighlight: '#16131F',

    success: '#7BB393',
    successSubtle: 'rgba(123, 179, 147, 0.16)',
    successText: '#86BE9E',
    danger: '#FF7B7B',
    dangerSubtle: 'rgba(255, 123, 123, 0.16)',
    dangerText: '#FF8A8A',
    warning: '#FFC526',
    warningSubtle: 'rgba(255, 197, 38, 0.16)',
    warningText: '#FFC526',

    border: '#2C2836',
    borderStrong: '#47425A',
    borderOnBrand: 'rgba(255, 255, 255, 0.30)',

    scrim: 'rgba(0, 0, 0, 0.6)',
    overlayOnImage: 'rgba(0, 0, 0, 0.45)',
    onImage: '#FFFFFF',
    onImageMuted: 'rgba(255, 255, 255, 0.80)',

    shadow: '#000000',

    tabBarBackground: '#0E0C14',
    tabBarActive: '#BBA5E6',
    tabBarInactive: '#8C889C',

    inputBackground: '#24212D',
    inputPlaceholder: '#8C889C',
    inputBorder: '#24212D',
    inputBorderFocused: '#A68BDB',

    skeleton: '#24212D',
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

    inputBackground: '#EEEBF4',
    inputPlaceholder: '#6E6A84',
    inputBorder: '#EEEBF4',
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

    inputBackground: '#262234',
    inputPlaceholder: '#8B8699',
    inputBorder: '#262234',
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
