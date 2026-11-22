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

import i18n, { initI18n, SUPPORTED_LOCALES } from '../index';
import { fieldLabel, profileFieldOptionLabel, shapeKeyLabel } from '../../utils/labels';

import en from '../locales/en.json';
import es from '../locales/es.json';

/**
 * The backend owns the catalog of global profile fields and sends each one's
 * translation key rather than a label. If the app ships without that key, the
 * field renders a humanized guess — readable, but in the wrong language and
 * never what the product decided to call it. These tests pin the catalog on
 * both sides so a field added server-side cannot quietly reach users unnamed.
 *
 * Keep in step with database/seeders/ProfileFieldDefinitionSeeder.php.
 */

const CATALOG = [
  'birth_date',
  'gender',
  'sexual_orientation',
  'blood_type',
  'health_coverage',
  'emergency_contact',
  'allergies',
  'dietary_restrictions',
];

/** Enum fields whose stored codes are not legible on their own. */
const OPTIONS: Record<string, string[]> = {
  gender: ['male', 'female', 'non_binary', 'other', 'prefer_not_say'],
  sexual_orientation: [
    'heterosexual',
    'homosexual',
    'bisexual',
    'asexual',
    'pansexual',
    'other',
    'prefer_not_say',
  ],
};

/** Sub-keys of the structured emergency-contact value. */
const SHAPE_KEYS = ['name', 'phone', 'relationship'];

const BUNDLES: Record<string, Record<string, unknown>> = { es, en };

beforeAll(async () => {
  await initI18n();
});

describe('the profile field catalog is complete in every locale', () => {
  it.each(SUPPORTED_LOCALES)('%s names every global field', (locale) => {
    const fields = (BUNDLES[locale] as { profile: { fields: Record<string, { label: string }> } })
      .profile.fields;

    expect(Object.keys(fields).sort()).toEqual([...CATALOG].sort());
    Object.values(fields).forEach(({ label }) => expect(label).toMatch(/\S/));
  });

  it.each(SUPPORTED_LOCALES)('%s names every enum option', (locale) => {
    const bundle = (BUNDLES[locale] as { enums: { profileFields: Record<string, object> } }).enums
      .profileFields;

    Object.entries(OPTIONS).forEach(([field, options]) => {
      expect(Object.keys(bundle[field]).sort()).toEqual([...options].sort());
    });
  });

  it.each(SUPPORTED_LOCALES)('%s names every structured sub-key', (locale) => {
    const shape = (BUNDLES[locale] as { enums: { shapeKeys: Record<string, string> } }).enums
      .shapeKeys;

    SHAPE_KEYS.forEach((key) => expect(shape[key]).toMatch(/\S/));
  });
});

describe('the resolvers read the catalog rather than the key', () => {
  it('translates a field label in each locale', async () => {
    await i18n.changeLanguage('es');
    expect(fieldLabel('profile.fields.blood_type.label')).toBe('Tipo de sangre');

    await i18n.changeLanguage('en');
    expect(fieldLabel('profile.fields.blood_type.label')).toBe('Blood type');

    await i18n.changeLanguage('es');
  });

  it('translates an enum option in each locale', async () => {
    await i18n.changeLanguage('es');
    expect(profileFieldOptionLabel('gender', 'prefer_not_say')).toBe('Prefiero no decirlo');

    await i18n.changeLanguage('en');
    expect(profileFieldOptionLabel('gender', 'prefer_not_say')).toBe('Prefer not to say');

    await i18n.changeLanguage('es');
  });

  it('translates a structured sub-key', () => {
    expect(shapeKeyLabel('phone')).toBe('Teléfono');
  });

  it('never leaks a raw translation key for an unknown field', () => {
    const label = fieldLabel('profile.fields.shoe_size.label');

    expect(label).not.toContain('profile.fields');
    expect(label).not.toContain('.label');
    expect(label).toBe('Shoe size');
  });

  it('prefers an explicit fallback for a community custom field', () => {
    expect(fieldLabel('custom:17', 'Talla de camiseta')).toBe('Talla de camiseta');
  });

  it('leaves an already legible code alone', () => {
    expect(profileFieldOptionLabel('blood_type', 'O+')).toBe('O+');
  });
});
