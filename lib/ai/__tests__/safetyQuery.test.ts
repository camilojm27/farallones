import { generate } from '..';
import { answerSafety, askSafety, bloodTypeIn, resolveSafetyQuery, SAFETY_MODE } from '../safetyQuery';
import { checkSafety, SAFETY_SAMPLES, SAMPLE_ROSTER } from '../trailSamples';
import type { TrailAttendee } from '../../../types';

jest.mock('..', () => ({ ...jest.requireActual('..'), generate: jest.fn() }));

const person = (id: number, first: string, last: string, extra: Partial<TrailAttendee> = {}): TrailAttendee => ({
    attendee_id: id,
    user_id: id,
    first_name: first,
    last_name: last,
    phone_number: null,
    country_code: 'CO',
    blood_type: null,
    allergies: [],
    health_coverage: null,
    emergency_contact: null,
    attended: null,
    attendance_marked_at: null,
    ...extra,
});

const pack = [
    person(1, 'Mateo', 'Ardila', { blood_type: 'O-', emergency_contact: { name: 'Rosa Ardila', phone: '3155550201', relationship: 'Mamá' } }),
    person(2, 'Laura', 'Caicedo', { blood_type: 'A+', allergies: ['Maní', 'Mariscos'], phone_number: '3105550107' }),
    person(3, 'Laura', 'Gómez', { blood_type: 'O-' }),
    person(4, 'Ana', 'Quintero'),
];
const roster = pack.map((a) => ({ id: a.attendee_id, firstName: a.first_name, lastName: a.last_name }));

describe('resolveSafetyQuery', () => {
    it('ignores a blood type or "who" copied into the person slot', () => {
        // Seen from Apple's on-device model on iOS (FARA-77).
        expect(resolveSafetyQuery({ field: 'blood_type', person: 'O negativo' }, '¿Quién tiene sangre O negativo?', roster)).toEqual({
            kind: 'ask',
            field: 'blood_type',
            ids: null,
            bloodType: 'O-',
        });
        expect(resolveSafetyQuery({ field: 'allergies', person: 'Who' }, 'Who is allergic?', roster)).toMatchObject({ kind: 'ask', ids: null });
    });

    it('reads who is allergic as a question about everyone', () => {
        expect(resolveSafetyQuery({ field: 'allergies', person: null }, '¿Quién es alérgico?', roster)).toEqual({ kind: 'ask', field: 'allergies', ids: null, bloodType: null });
    });

    it('keeps the person only when the question names them', () => {
        expect(resolveSafetyQuery({ field: 'blood_type', person: 'Mateo' }, '¿Qué tipo de sangre tiene Mateo?', roster)).toMatchObject({ ids: [1] });
        expect(resolveSafetyQuery({ field: 'blood_type', person: 'Ana' }, '¿Qué tipo de sangre tiene Mateo?', roster)).toMatchObject({ ids: null });
    });

    it('shows both people who share a name', () => {
        expect(resolveSafetyQuery({ field: 'blood_type', person: 'Laura' }, '¿Qué sangre tiene Laura?', roster)).toMatchObject({ ids: [2, 3] });
    });

    it('says when the person is not on the list', () => {
        expect(resolveSafetyQuery({ field: 'phone', person: 'Pedro' }, '¿Cuál es el teléfono de Pedro?', roster)).toEqual({ kind: 'unknown_person', field: 'phone', mention: 'pedro' });
    });

    it('replaces a field the question gives no word for', () => {
        expect(resolveSafetyQuery({ field: 'blood_type' }, '¿Quién es alérgico?', roster)).toMatchObject({ field: 'allergies' });
        expect(resolveSafetyQuery({ field: 'nonsense' }, 'hola', roster)).toEqual({ kind: 'not_understood' });
    });

    it('reads the blood type from the question, never from the model', () => {
        expect(resolveSafetyQuery({ field: 'blood_type', blood_type: 'AB+' }, '¿Quién tiene sangre O negativo?', roster)).toMatchObject({ bloodType: 'O-' });
        expect(bloodTypeIn('who has O negative blood?')).toBe('O-');
        expect(bloodTypeIn('¿alguien AB+?')).toBe('AB+');
        expect(bloodTypeIn('¿qué tipo de sangre tiene Ana?')).toBeNull();
    });
});

describe('answerSafety', () => {
    it('lists only the people with allergies, with the stored values', () => {
        const answer = answerSafety({ kind: 'ask', field: 'allergies', ids: null, bloodType: null }, pack);
        expect(answer).toMatchObject({ kind: 'rows', rows: [{ attendeeId: 2, name: 'Laura Caicedo', value: 'Maní, Mariscos' }], withoutData: 3 });
    });

    it('filters by a blood type', () => {
        const answer = answerSafety({ kind: 'ask', field: 'blood_type', ids: null, bloodType: 'O-' }, pack);
        expect(answer.kind === 'rows' && answer.rows.map((r) => r.attendeeId)).toEqual([1, 3]);
    });

    it('gives the emergency contact with a number to call, or says it was not shared', () => {
        const answer = answerSafety({ kind: 'ask', field: 'emergency_contact', ids: [1, 4], bloodType: null }, pack);
        expect(answer).toMatchObject({
            rows: [
                { name: 'Mateo Ardila', value: 'Rosa Ardila (Mamá), 3155550201', phone: '3155550201' },
                { name: 'Ana Quintero', value: null, phone: null },
            ],
        });
    });
});

describe('the sample questions', () => {
    it('grade right when the model answers as expected', () => {
        for (const sample of SAFETY_SAMPLES) {
            const query = resolveSafetyQuery({ field: sample.field, person: sample.person ?? null }, sample.question, SAMPLE_ROSTER);
            expect({ q: sample.question, failures: checkSafety(sample, query) }).toEqual({ q: sample.question, failures: [] });
        }
    });
});

describe('askSafety', () => {
    it('runs only on the phone and never shows the model any health data', async () => {
        (generate as jest.Mock).mockResolvedValue({ text: '', json: { field: 'allergies' }, source: 'on_device', ms: 500 });
        const result = await askSafety('¿Quién es alérgico?', pack);
        const call = (generate as jest.Mock).mock.calls[0][0];
        expect(call.mode).toBe('only_on_device');
        expect(SAFETY_MODE).toBe('only_on_device');
        expect(JSON.stringify({ prompt: call.prompt, system: call.system })).not.toMatch(/Maní|Mariscos|3155550201|Caicedo|Rosa/);
        expect(result.answer.kind).toBe('rows');
    });
});
