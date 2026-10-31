import { PALETTES, palettes, type ThemeTokens } from '../tokens';

/**
 * The semantic roles are three tokens each and the split only holds if the
 * *Text variant is actually legible over the *Subtle fill. These are the
 * numbers that broke once already: a migration mapped a 10% tint onto the
 * plain accent token, which left success-colored text on a success-colored
 * surface at 1.00:1.
 */

const AA_NORMAL_TEXT = 4.5;

function channel(value: number): number {
    const v = value / 255;

    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function parse(color: string): { rgb: [number, number, number]; alpha: number } {
    const hex = color.match(/^#([0-9a-f]{6})$/i);

    if (hex) {
        const n = parseInt(hex[1], 16);

        return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], alpha: 1 };
    }

    const rgba = color.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);

    if (!rgba) {
        throw new Error(`unparseable color: ${color}`);
    }

    return {
        rgb: [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])],
        alpha: rgba[4] === undefined ? 1 : Number(rgba[4]),
    };
}

/** Flattens a translucent token onto the opaque surface it is painted on. */
function composite(color: string, over: string): [number, number, number] {
    const top = parse(color);
    const bottom = parse(over);

    return [0, 1, 2].map(
        (i) => top.rgb[i] * top.alpha + bottom.rgb[i] * (1 - top.alpha),
    ) as [number, number, number];
}

function luminance([r, g, b]: [number, number, number]): number {
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(foreground: string, background: string, surface: string): number {
    const a = luminance(composite(foreground, surface));
    const b = luminance(composite(background, surface));

    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const everyPalette = PALETTES.flatMap((palette) =>
    (['light', 'dark'] as const).map(
        (mode) => [`${palette}/${mode}`, palettes[palette][mode]] as const,
    ),
);

describe('semantic text over its own tint', () => {
    const roles: [keyof ThemeTokens, keyof ThemeTokens][] = [
        ['dangerText', 'dangerSubtle'],
        ['successText', 'successSubtle'],
        ['warningText', 'warningSubtle'],
    ];

    describe.each(everyPalette)('%s', (_name, tokens) => {
        it.each(roles)('%s reads at AA over %s', (text, fill) => {
            const ratio = contrast(tokens[text], tokens[fill], tokens.surface);

            expect(Number(ratio.toFixed(2))).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
        });
    });
});

describe('semantic text over the plain surfaces', () => {
    describe.each(everyPalette)('%s', (_name, tokens) => {
        it.each(['dangerText', 'successText', 'warningText'] as const)(
            '%s reads at AA over surface and background',
            (text) => {
                (['surface', 'background'] as const).forEach((ground) => {
                    const ratio = contrast(tokens[text], tokens[ground], tokens.surface);

                    expect(Number(ratio.toFixed(2))).toBeGreaterThanOrEqual(AA_NORMAL_TEXT);
                });
            },
        );
    });
});
