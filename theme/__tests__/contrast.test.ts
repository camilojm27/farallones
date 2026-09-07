import { palettes, PALETTES, type ResolvedMode, type ThemeTokens } from '../tokens';
import { chrome } from '../chrome';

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

    return (hi + 0.05) / (lo + 0.05);
}

const combos: [string, ThemeTokens, boolean][] = PALETTES.flatMap((palette) =>
    (['light', 'dark'] as ResolvedMode[]).map(
        (mode) =>
            [`${palette}/${mode}`, palettes[palette][mode], chrome[palette].navLabels] as [
                string,
                ThemeTokens,
                boolean,
            ],
    ),
);

describe('tab bar contrast', () => {
    it.each(combos)('%s keeps both tab states legible', (_name, c, hasLabels) => {
        // Icons need 3:1; a palette that also prints labels needs 4.5:1 text contrast.
        const floor = hasLabels ? 4.5 : 3;

        expect(contrast(c.tabBarActive, c.tabBarBackground)).toBeGreaterThanOrEqual(floor);
        expect(contrast(c.tabBarInactive, c.tabBarBackground)).toBeGreaterThanOrEqual(floor);
    });

    it.each(combos)('%s makes the open tab the brighter of the two', (_name, c) => {
        // The bar shipped with this backwards: dawn yellow sat at 3.76:1 on the
        // purple fill while plain white inactive reached 6.72:1, so the tab you
        // were not on drew the eye.
        expect(contrast(c.tabBarActive, c.tabBarBackground)).toBeGreaterThan(
            contrast(c.tabBarInactive, c.tabBarBackground),
        );
    });
});
