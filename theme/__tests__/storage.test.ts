import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_PREFERENCE, loadThemePreference, normalizeMode, saveThemePreference } from '../storage';

// babel-jest hoists jest.mock above the imports; `mock`-prefixed names may be used inside it.
const mockStore: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: {
        getItem: jest.fn(async (key: string) => mockStore[key] ?? null),
        setItem: jest.fn(async (key: string, value: string) => {
            mockStore[key] = value;
        }),
        removeItem: jest.fn(async (key: string) => {
            delete mockStore[key];
        }),
    },
}));

describe('theme storage', () => {
    beforeEach(() => {
        Object.keys(mockStore).forEach((key) => delete mockStore[key]);
        jest.clearAllMocks();
    });

    it('returns the default preference when nothing is stored', async () => {
        await expect(loadThemePreference()).resolves.toEqual(DEFAULT_PREFERENCE);
    });

    it('persists and reads back the mode', async () => {
        await saveThemePreference({ mode: 'dark' });

        expect(AsyncStorage.setItem).toHaveBeenCalledWith('app.theme.mode', 'dark');
        await expect(loadThemePreference()).resolves.toEqual({ mode: 'dark' });
    });

    it('falls back when the stored mode is not recognized', async () => {
        mockStore['app.theme.mode'] = 'sepia';

        await expect(loadThemePreference()).resolves.toEqual({ mode: 'system' });
    });

    it('ignores a palette left behind by an older build', async () => {
        mockStore['app.theme.palette'] = 'sobrio';
        mockStore['app.theme.mode'] = 'light';

        await expect(loadThemePreference()).resolves.toEqual({ mode: 'light' });
    });

    it('returns the default when storage throws', async () => {
        (AsyncStorage.getItem as jest.Mock).mockRejectedValueOnce(new Error('unavailable'));

        await expect(loadThemePreference()).resolves.toEqual(DEFAULT_PREFERENCE);
    });

    it('rejects unknown modes', () => {
        expect(normalizeMode('dark')).toBe('dark');
        expect(normalizeMode('auto')).toBeNull();
    });
});
