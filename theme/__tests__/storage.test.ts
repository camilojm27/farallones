const store: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: {
        multiGet: jest.fn(async (keys: string[]) => keys.map((key) => [key, store[key] ?? null])),
        setItem: jest.fn(async (key: string, value: string) => {
            store[key] = value;
        }),
        removeItem: jest.fn(async (key: string) => {
            delete store[key];
        }),
    },
}));

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
    DEFAULT_PREFERENCE,
    loadThemePreference,
    normalizeMode,
    normalizePalette,
    saveThemePreference,
} from '../storage';

describe('theme storage', () => {
    beforeEach(() => {
        Object.keys(store).forEach((key) => delete store[key]);
        jest.clearAllMocks();
    });

    it('returns the default preference when nothing is stored', async () => {
        await expect(loadThemePreference()).resolves.toEqual(DEFAULT_PREFERENCE);
    });

    it('persists and reads back a preference', async () => {
        await saveThemePreference({ palette: 'sobrio' });

        expect(AsyncStorage.setItem).toHaveBeenCalledWith('app.theme.palette', 'sobrio');
        await expect(loadThemePreference()).resolves.toEqual({ palette: 'sobrio', mode: 'system' });
    });

    it('persists each key independently', async () => {
        await saveThemePreference({ palette: 'sobrio' });
        await saveThemePreference({ mode: 'dark' });

        await expect(loadThemePreference()).resolves.toEqual({ palette: 'sobrio', mode: 'dark' });
    });

    it('falls back per key when a stored value is not recognized', async () => {
        store['app.theme.palette'] = 'neon';
        store['app.theme.mode'] = 'dark';

        await expect(loadThemePreference()).resolves.toEqual({ palette: 'aventura', mode: 'dark' });
    });

    it('returns the default when storage throws', async () => {
        (AsyncStorage.multiGet as jest.Mock).mockRejectedValueOnce(new Error('unavailable'));

        await expect(loadThemePreference()).resolves.toEqual(DEFAULT_PREFERENCE);
    });

    it('rejects unknown values', () => {
        expect(normalizePalette('sobrio')).toBe('sobrio');
        expect(normalizePalette('neon')).toBeNull();
        expect(normalizeMode('dark')).toBe('dark');
        expect(normalizeMode('auto')).toBeNull();
    });
});
