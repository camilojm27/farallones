jest.mock('@react-native-async-storage/async-storage', () => {
  const store: Record<string, string> = {};
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (k: string) => store[k] ?? null),
      setItem: jest.fn(async (k: string, v: string) => {
        store[k] = v;
      }),
      removeItem: jest.fn(async (k: string) => {
        delete store[k];
      }),
    },
  };
});

jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: 'es' }],
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n, {
  clearStoredLocale,
  deviceLocale,
  initI18n,
  normalizeLocale,
  setAppLocale,
} from '../index';
import {
  countryName,
  docTypeLabel,
  roleLabel,
  vehicleTypeLabel,
} from '../../utils/labels';

beforeAll(async () => {
  await initI18n();
});

describe('locale resolution', () => {
  it('narrows BCP-47 tags to a supported AppLocale', () => {
    expect(normalizeLocale('en-US')).toBe('en');
    expect(normalizeLocale('ES')).toBe('es');
    expect(normalizeLocale('fr')).toBeNull();
    expect(normalizeLocale(null)).toBeNull();
  });

  it('reads the device locale from expo-localization', () => {
    expect(deviceLocale()).toBe('es');
  });

  it('defaults to Spanish on init', () => {
    expect(i18n.language).toBe('es');
  });
});

describe('label helpers (Spanish)', () => {
  it('resolves enum codes case-insensitively', () => {
    expect(roleLabel('owner')).toBe('Propietario');
    expect(roleLabel('OWNER')).toBe('Propietario');
    expect(docTypeLabel('cc')).toBe('Cédula de ciudadanía');
    expect(docTypeLabel('CC')).toBe('Cédula de ciudadanía');
    expect(vehicleTypeLabel('car')).toBe('Carro');
  });

  it('humanizes unknown codes instead of rendering blank', () => {
    expect(roleLabel('super_admin')).toBe('Super admin');
    expect(docTypeLabel('xyz')).toBe('Xyz');
  });
});

describe('label helpers (English)', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('en');
  });
  afterAll(async () => {
    await i18n.changeLanguage('es');
  });

  it('resolves enum codes in the active language', () => {
    expect(roleLabel('owner')).toBe('Owner');
    expect(docTypeLabel('CC')).toBe('Citizenship ID');
  });

  it('localizes country names via Intl.DisplayNames with a server fallback', () => {
    const name = countryName('CO', 'Colombia');
    expect(typeof name).toBe('string');
    expect(name.length).toBeGreaterThan(0);
  });
});

describe('preference persistence', () => {
  it('setAppLocale persists the override and applies it', async () => {
    await setAppLocale('en');
    expect(i18n.language).toBe('en');
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('app.locale', 'en');
    await setAppLocale('es');
  });

  it('clearStoredLocale removes the override and falls back to the device locale', async () => {
    await setAppLocale('en');
    const result = await clearStoredLocale();
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith('app.locale');
    expect(result).toBe('es');
    expect(i18n.language).toBe('es');
  });
});
