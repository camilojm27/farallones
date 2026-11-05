import { aventuraLight, palettes, PALETTES } from '../tokens';

const COLOR_PATTERN = /^#[0-9A-F]{6}$|^rgba\(\s*\d+,\s*\d+,\s*\d+,\s*(0|1|0?\.\d+)\s*\)$/i;

const referenceKeys = Object.keys(aventuraLight).sort();

describe('theme tokens', () => {
    it.each(PALETTES.flatMap((palette) => (['light', 'dark'] as const).map((mode) => [palette, mode] as const)))(
        '%s/%s exposes exactly the same token set',
        (palette, mode) => {
            expect(Object.keys(palettes[palette][mode]).sort()).toEqual(referenceKeys);
        },
    );

    it.each(PALETTES.flatMap((palette) => (['light', 'dark'] as const).map((mode) => [palette, mode] as const)))(
        '%s/%s only holds valid color strings',
        (palette, mode) => {
            const invalid = Object.entries(palettes[palette][mode])
                .filter(([, value]) => typeof value !== 'string' || !COLOR_PATTERN.test(value))
                .map(([token, value]) => `${token}=${value}`);

            expect(invalid).toEqual([]);
        },
    );

    it('keeps the Aventura light palette on the original brand colors', () => {
        expect(aventuraLight.brand).toBe('#6B4C9A');
        expect(aventuraLight.action).toBe('#F5B800');
        expect(aventuraLight.highlight).toBe('#F5B800');
        expect(aventuraLight.success).toBe('#5A8C6F');
        expect(aventuraLight.danger).toBe('#FF6B6B');
    });

    it('builds Aventura light on a Base monochrome foundation', () => {
        // A white page, flat gray fills, near-black ink: color is an accent.
        expect(aventuraLight.background).toBe('#FFFFFF');
        expect(aventuraLight.surface).toBe('#FFFFFF');
        expect(aventuraLight.inputBackground).toBe(aventuraLight.surfaceMuted);
        expect(aventuraLight.tabBarBackground).toBe(aventuraLight.background);
    });

    it('never uses coral or dawn yellow in the Sobrio palettes', () => {
        (['light', 'dark'] as const).forEach((mode) => {
            const values = Object.values(palettes.sobrio[mode]).map((value) => value.toUpperCase());
            expect(values).not.toContain('#FF6B6B');
            expect(values).not.toContain('#F5B800');
        });
    });

    it('derives the Sobrio call to action from the brand color', () => {
        expect(palettes.sobrio.light.action).toBe(palettes.sobrio.light.brand);
        expect(palettes.sobrio.dark.action).toBe(palettes.sobrio.dark.brand);
    });
});
