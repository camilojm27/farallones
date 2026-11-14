import { buildExtraData, fieldId, isPresent, missingFieldErrors, requiredFieldErrors, requirementLabel } from '../joinForm';
import type { RegistrationRequirement } from '../../types';

const t = ((key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${JSON.stringify(opts)}` : key)) as any;

const field = (overrides: Partial<RegistrationRequirement>): RegistrationRequirement =>
    ({
        type: 'global',
        field_key: null,
        custom_field_id: null,
        custom_field_slug: null,
        label: 'profile.fields.blood_type.label',
        is_required: true,
        already_satisfied: false,
        ...overrides,
    }) as RegistrationRequirement;

describe('joinForm helpers', () => {
    const blood = field({ field_key: 'blood_type' });
    const shirt = field({ type: 'custom', custom_field_id: 7, custom_field_slug: 'talla', label: 'Talla', is_required: false });

    it('keys fields and detects empty values', () => {
        expect(fieldId(blood)).toBe('blood_type');
        expect(fieldId(shirt)).toBe('custom:7');
        expect(isPresent('  ')).toBe(false);
        expect(isPresent({ name: '', phone: '300' })).toBe(true);
        expect(isPresent([])).toBe(false);
        expect(requirementLabel(blood)).toBe('Blood Type');
    });

    it('flags only required empty fields', () => {
        const errors = requiredFieldErrors([blood, shirt], {}, t);
        expect(Object.keys(errors)).toEqual(['blood_type']);
        expect(requiredFieldErrors([blood], { blood_type: 'O+' }, t)).toEqual({});
    });

    it('builds extra_data with globals and custom fields', () => {
        expect(buildExtraData([blood, shirt], { blood_type: 'O+', 'custom:7': 'M' })).toEqual({
            blood_type: 'O+',
            custom_fields: { talla: 'M' },
        });
        expect(buildExtraData([blood, shirt], { blood_type: '' })).toEqual({});
    });

    it('maps a 422 missing_fields list to field errors', () => {
        expect(missingFieldErrors([{ field_key: 'blood_type', custom_field_id: null }, { field_key: null, custom_field_id: 7 }], t)).toEqual({
            blood_type: 'join.dataRequired',
            'custom:7': 'join.dataRequired',
        });
        expect(missingFieldErrors(undefined, t)).toEqual({});
    });
});
