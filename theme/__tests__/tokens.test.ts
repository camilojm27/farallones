import { dark, light, themes } from '../tokens';

const COLOR_PATTERN = /^#[0-9A-F]{6}$|^rgba\(\s*\d+,\s*\d+,\s*\d+,\s*(0|1|0?\.\d+)\s*\)$/i;

const referenceKeys = Object.keys(light).sort();
const modes = ['light', 'dark'] as const;

/** The four brand colors plus the tints the guide derives from them. */
const BRAND = {
    mountain: '#6B4C9A',
    dawn: '#F5B800',
    spice: '#FF6B6B',
    night: '#1A1226',
};

describe('theme tokens', () => {
    it.each(modes)('%s exposes exactly the same token set', (mode) => {
        expect(Object.keys(themes[mode]).sort()).toEqual(referenceKeys);
    });

    it.each(modes)('%s only holds valid color strings', (mode) => {
        const invalid = Object.entries(themes[mode])
            .filter(([, value]) => typeof value !== 'string' || !COLOR_PATTERN.test(value))
            .map(([token, value]) => `${token}=${value}`);

        expect(invalid).toEqual([]);
    });

    it('keeps the light mode on the brand colors', () => {
        expect(light.brand).toBe(BRAND.mountain);
        expect(light.action).toBe(BRAND.dawn);
        expect(light.spice).toBe(BRAND.spice);
        expect(light.night).toBe(BRAND.night);
        expect(light.inverseSurface).toBe(BRAND.night);
    });

    it('does not shift Alba or Ají in the dark', () => {
        expect(dark.action).toBe(BRAND.dawn);
        expect(dark.spice).toBe(BRAND.spice);
    });

    it('prints text on Alba and Ají in Noche, never white', () => {
        modes.forEach((mode) => {
            expect(themes[mode].onAction).toBe(BRAND.night);
            expect(themes[mode].onSpice).toBe(BRAND.night);
        });
    });

    it('keeps errors off Ají', () => {
        modes.forEach((mode) => {
            const t = themes[mode];
            [t.danger, t.dangerText].forEach((value) => expect(value.toUpperCase()).not.toBe(BRAND.spice));
        });
    });

    it('inverts the ticket bar in the dark', () => {
        expect(dark.inverseSurface).toBe(light.surfaceMuted);
        expect(dark.onInverseSurface).toBe(BRAND.night);
    });

    it('matches the guide for the page and surfaces', () => {
        expect([light.background, light.surface, light.surfaceMuted]).toEqual(['#FBFAFD', '#FFFFFF', '#EFEBF7']);
        expect([dark.background, dark.surface, dark.surfaceMuted]).toEqual(['#120C1C', '#1F162E', '#2A1D40']);
    });

    it('draws fields on the surface with the strong border', () => {
        modes.forEach((mode) => {
            const t = themes[mode];
            expect(t.inputBackground).toBe(t.surface);
            expect(t.inputBorder).toBe(t.borderStrong);
            expect(t.inputBorderFocused).toBe(t.brand);
        });
    });
});
