import { themes, type ResolvedMode, type ThemeTokens } from '../tokens';

/** WCAG 2.1 relative luminance. */
function luminance(hex: string): number {
    const value = hex.replace('#', '');
    const channel = (pair: string) => {
        const n = parseInt(pair, 16) / 255;
        return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
    };
    const [r, g, b] = [value.slice(0, 2), value.slice(2, 4), value.slice(4, 6)].map(channel);

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);

    return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
}

const AA = 4.5;
const AA_LARGE = 3;

const combos: [ResolvedMode, ThemeTokens][] = (['light', 'dark'] as const).map((mode) => [mode, themes[mode]]);

describe('tab bar contrast', () => {
    it.each(combos)('%s keeps both tab states legible', (_name, c) => {
        // Every tab prints its label under the icon, so both states are text
        // and need the 4.5:1 AA floor.
        expect(contrast(c.tabBarActive, c.tabBarBackground)).toBeGreaterThanOrEqual(AA);
        expect(contrast(c.tabBarInactive, c.tabBarBackground)).toBeGreaterThanOrEqual(AA);
    });

    it.each(combos)('%s sets the open-tab pill apart from the bar', (_name, c) => {
        // The pill is the state, so it must read as a shape, not a tint.
        expect(contrast(c.tabActiveBackground, c.tabBarBackground)).toBeGreaterThanOrEqual(AA_LARGE);
        expect(contrast(c.tabActiveBackground, c.background)).toBeGreaterThanOrEqual(AA_LARGE);
    });

    it.each(combos)('%s makes the open tab the brighter of the two', (_name, c) => {
        // The bar shipped with this backwards once: the tab you were not on
        // drew the eye.
        expect(contrast(c.tabBarActive, c.tabBarBackground)).toBeGreaterThan(
            contrast(c.tabBarInactive, c.tabBarBackground),
        );
    });
});

describe('brand roles', () => {
    // [foreground, background]: every pair the guide prints text with.
    const textPairs: [keyof ThemeTokens, keyof ThemeTokens][] = [
        ['onNight', 'night'],
        ['onNightMuted', 'night'],
        ['onNight', 'nightRaised'],
        ['onNightMuted', 'nightRaised'],
        ['onAction', 'action'],
        ['onSpice', 'spice'],
        ['onInverseSurface', 'inverseSurface'],
        ['onInverseSurfaceMuted', 'inverseSurface'],
        ['onBrand', 'brand'],
        ['onTabActive', 'tabActiveBackground'],
        ['brandStrong', 'background'],
        ['brandStrong', 'surface'],
        ['textPrimary', 'background'],
        ['textPrimary', 'surfaceMuted'],
        ['textSecondary', 'background'],
        ['textSecondary', 'surface'],
        ['textSecondary', 'surfaceMuted'],
        ['textMuted', 'background'],
        ['textMuted', 'surface'],
        ['inputPlaceholder', 'inputBackground'],
    ];

    describe.each(combos)('%s', (_name, c) => {
        it.each(textPairs)('%s reads at AA on %s', (fg, bg) => {
            expect(contrast(c[fg], c[bg])).toBeGreaterThanOrEqual(AA);
        });

        it('keeps the date block legible on the muted fill', () => {
            // The month line is small type; the day number is display size.
            expect(contrast(c.textPrimary, c.surfaceMuted)).toBeGreaterThanOrEqual(AA);
        });

        it('shows taken seats apart from free ones', () => {
            expect(contrast(c.seatFilled, c.seatEmpty)).toBeGreaterThanOrEqual(AA_LARGE);
        });

        it('draws the focus ring at 3:1 on the field', () => {
            expect(contrast(c.inputBorderFocused, c.inputBackground)).toBeGreaterThanOrEqual(AA_LARGE);
        });
    });

    it('never uses Ají or Montaña as text on the light page', () => {
        // Section 3 of the guide: they do not reach 4.5:1 on paper, which is
        // why colored text takes brandStrong.
        expect(contrast(themes.light.spice, themes.light.background)).toBeLessThan(AA);
        expect(contrast(themes.light.brandStrong, themes.light.background)).toBeGreaterThanOrEqual(AA);
    });
});
