jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: { getItem: jest.fn(async () => null), setItem: jest.fn(), removeItem: jest.fn() },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));

import { initI18n } from '../../i18n';
import {
    DOCUMENT_STEP,
    documentDetail,
    formatProfileDate,
    formatProfileValue,
    groupProfileFields,
    hasProfileValue,
    missingProfileData,
    vehicleDetail,
} from '../profile';
import type { ProfileFieldDefinition } from '../../types';

const def = (field_key: string, data_type = 'string'): ProfileFieldDefinition => ({
    field_key,
    data_type,
    validation_rules: {},
    is_pii: true,
    countries: null,
    i18n_label_key: `profile.fields.${field_key}.label`,
});

const CATALOG = [
    def('dietary_restrictions', 'json'),
    def('gender', 'enum'),
    def('emergency_contact', 'json'),
    def('birth_date', 'date'),
    def('blood_type', 'enum'),
    def('health_coverage'),
    def('sexual_orientation', 'enum'),
];

beforeAll(async () => {
    await initI18n();
});

describe('groupProfileFields', () => {
    it('splits the catalog by purpose in reading order', () => {
        const groups = groupProfileFields(CATALOG);
        expect(groups.personal.map((d) => d.field_key)).toEqual(['birth_date', 'gender', 'sexual_orientation']);
        expect(groups.safety.map((d) => d.field_key)).toEqual([
            'blood_type', 'emergency_contact', 'health_coverage', 'dietary_restrictions',
        ]);
    });

    it('puts an unknown field in personal, after the known ones', () => {
        const groups = groupProfileFields([def('shoe_size'), def('birth_date', 'date')]);
        expect(groups.personal.map((d) => d.field_key)).toEqual(['birth_date', 'shoe_size']);
    });
});

describe('missingProfileData', () => {
    it('counts the commonly asked fields without a value, then the document', () => {
        const missing = missingProfileData(
            CATALOG,
            { birth_date: '1990-01-01', emergency_contact: { name: '', phone: '' }, gender: '' },
            0,
        );
        expect(missing.steps).toEqual(['blood_type', 'emergency_contact', 'health_coverage', DOCUMENT_STEP]);
        expect(missing.needsDocument).toBe(true);
    });

    it('never asks for a field the catalog does not offer', () => {
        const missing = missingProfileData([def('blood_type', 'enum')], { blood_type: 'O+' }, 1);
        expect(missing.steps).toEqual([]);
    });
});

describe('values as a person reads them', () => {
    it('treats blank strings, empty lists and empty objects as missing', () => {
        expect(hasProfileValue('  ')).toBe(false);
        expect(hasProfileValue([])).toBe(false);
        expect(hasProfileValue({ name: '' })).toBe(false);
        expect(hasProfileValue(0)).toBe(true);
    });

    it('writes a stored day in long form without shifting it', () => {
        expect(formatProfileDate('2026-01-01')).toBe('1 de enero de 2026');
        expect(formatProfileValue(def('birth_date', 'date'), '1990-12-31')).toBe('31 de diciembre de 1990');
    });

    it('labels enum codes and joins lists and contacts', () => {
        expect(formatProfileValue(def('gender', 'enum'), 'prefer_not_say')).toBe('Prefiero no decirlo');
        expect(formatProfileValue(def('blood_type', 'enum'), 'O+')).toBe('O+');
        expect(formatProfileValue(def('dietary_restrictions', 'json'), ['vegano', 'sin gluten'])).toBe(
            'vegano, sin gluten',
        );
        expect(
            formatProfileValue(def('emergency_contact', 'json'), {
                name: 'Luz',
                phone: '+57 300 999 8877',
                relationship: 'madre',
            }),
        ).toBe('Luz (madre), +57 300 999 8877');
        expect(formatProfileValue(def('health_coverage'), '')).toBeNull();
    });

    it('describes documents and vehicles in sentences', () => {
        const detail = documentDetail({
            document_number: '123',
            country_code: 'CO',
            is_primary: true,
            verified_at: null,
        });
        expect(detail).toMatch(/^Número 123, de Colombia\. Es tu documento principal\.$/);
        expect(
            vehicleDetail({ vehicle_type: 'car', capacity: 4, make: 'Mazda', model: '3', year: 2019, color: null }),
        ).toBe('Carro para 4 pasajeros. Mazda 3, 2019.');
    });
});
