import { buildNavigationTheme } from '../navigation';
import { resolveMode } from '../resolve';
import { palettes } from '../tokens';

describe('resolveMode', () => {
    it('follows the system scheme when the mode is "system"', () => {
        expect(resolveMode('system', 'dark')).toBe('dark');
        expect(resolveMode('system', 'light')).toBe('light');
    });

    it('falls back to light when the system scheme is unknown', () => {
        expect(resolveMode('system', null)).toBe('light');
        expect(resolveMode('system', undefined)).toBe('light');
        expect(resolveMode('system', 'unspecified')).toBe('light');
    });

    it('ignores the system scheme once the user picks a mode', () => {
        expect(resolveMode('light', 'dark')).toBe('light');
        expect(resolveMode('dark', 'light')).toBe('dark');
    });
});

describe('buildNavigationTheme', () => {
    it('maps tokens onto the React Navigation shape', () => {
        const theme = buildNavigationTheme(palettes.sobrio.dark, true);

        expect(theme.dark).toBe(true);
        expect(theme.colors.primary).toBe(palettes.sobrio.dark.brand);
        expect(theme.colors.background).toBe(palettes.sobrio.dark.background);
        expect(theme.colors.card).toBe(palettes.sobrio.dark.surface);
    });
});
