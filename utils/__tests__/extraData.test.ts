jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: { getItem: jest.fn(async () => null), setItem: jest.fn(), removeItem: jest.fn() },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));

import { initI18n } from '../../i18n';
import { dialable, extraDataRows } from '../extraData';

describe('extraDataRows', () => {
    beforeAll(async () => {
        await initI18n();
    });

    it('labels global fields and splits structured values into parts', () => {
        const rows = extraDataRows({
            blood_type: 'O+',
            gender: 'male',
            dietary_restrictions: ['vegano', 'sin gluten'],
            emergency_contact: { name: 'Luz', phone: '+57 300 999 8877', relationship: 'madre' },
            identity_document: { document_type: 'CC', document_number: '123', country_code: 'CO' },
            health_coverage: '',
        });

        expect(rows.map((r) => r.key)).toEqual([
            'blood_type', 'gender', 'dietary_restrictions', 'emergency_contact', 'identity_document',
        ]);
        expect(rows[0]).toMatchObject({ label: 'Tipo de sangre', value: 'O+' });
        expect(rows[1].value).not.toBe('male');
        expect(rows[2].value).toBe('vegano, sin gluten');

        const contact = rows[3];
        expect(contact.label).toBe('Contacto de emergencia');
        expect(contact.parts).toEqual([
            { key: 'name', label: 'Nombre', value: 'Luz' },
            { key: 'phone', label: 'Teléfono', value: '+57 300 999 8877', phone: '+573009998877' },
            { key: 'relationship', label: 'Parentesco', value: 'madre' },
        ]);

        const doc = rows[4];
        expect(doc.parts?.find((p) => p.key === 'document_type')?.value).toBe('Cédula de ciudadanía');
        expect(JSON.stringify(rows)).not.toContain('[object Object]');
    });

    it('never prints [object Object] for unknown nested shapes', () => {
        const rows = extraDataRows({ custom: [{ a: 1 }, { b: { c: 'x' } }] });
        expect(rows[0].value).not.toContain('[object Object]');
    });

    it('handles an empty or missing snapshot', () => {
        expect(extraDataRows(null)).toEqual([]);
        expect(extraDataRows({})).toEqual([]);
    });

    it('builds dialable numbers', () => {
        expect(dialable('+57 (300) 111-2233')).toBe('+573001112233');
        expect(dialable('300 111 2233')).toBe('3001112233');
    });
});
