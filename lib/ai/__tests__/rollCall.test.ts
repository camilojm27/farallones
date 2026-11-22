import { generate } from '..';
import { proposeMarks, readRollCall, resolveAmbiguity, resolveRollCall, ROLL_CALL_MODE } from '../rollCall';
import { checkRollCall, ROLL_CALL_SAMPLES, SAMPLE_ROSTER } from '../trailSamples';

jest.mock('..', () => ({ ...jest.requireActual('..'), generate: jest.fn() }));

const roster = [
    { id: 1, firstName: 'Mateo', lastName: 'Ardila' },
    { id: 2, firstName: 'Laura', lastName: 'Caicedo' },
    { id: 3, firstName: 'Laura', lastName: 'Gómez' },
    { id: 4, firstName: 'Ana', lastName: 'Quintero' },
    { id: 5, firstName: 'Santiago', lastName: 'Bonilla' },
];

describe('resolveRollCall', () => {
    it('"todos menos…" marks everyone else as here', () => {
        const reading = resolveRollCall({ rest: 'present', absent: ['Mateo'] }, 'Llegaron todos menos Mateo', roster);
        expect(reading).toMatchObject({ rest: 'present', named: [{ id: 1, attended: false }] });
        expect(proposeMarks(reading, roster, {})).toEqual({ 1: false, 2: true, 3: true, 4: true, 5: true });
    });

    it('"solo llegaron…" marks everyone else as missing', () => {
        const reading = resolveRollCall({ rest: 'absent', present: ['Ana', 'Santi'] }, 'Solo llegaron Ana y Santi', roster);
        expect(proposeMarks(reading, roster, {})).toEqual({ 1: false, 2: false, 3: false, 4: true, 5: true });
    });

    it('a name without a word for the others only changes that person', () => {
        const reading = resolveRollCall({ rest: null, present: ['Santiago'] }, 'Ya llegó Santiago', roster);
        expect(proposeMarks(reading, roster, { 1: false })).toEqual({ 1: false, 5: true });
    });

    it('drops an "everyone" the sentence never said', () => {
        expect(resolveRollCall({ rest: 'present', present: ['Ana'] }, 'Ya llegó Ana', roster).rest).toBeNull();
        expect(resolveRollCall({ rest: 'absent', present: ['Ana'] }, 'Ya llegó Ana', roster).rest).toBeNull();
    });

    it('reads "just got here" as a moment ago, not "only"', () => {
        // Seen from Apple's on-device model on iOS (FARA-77).
        expect(resolveRollCall({ rest: 'absent', present: ['Santiago'] }, 'Santiago just got here', roster).rest).toBeNull();
        expect(resolveRollCall({ rest: 'absent', present: ['Ana'] }, 'Just Ana made it', roster).rest).toBe('absent');
    });

    it('drops names the sentence never wrote', () => {
        const reading = resolveRollCall({ rest: 'present', absent: ['Mateo', 'Ana'] }, 'Están todos menos Mateo', roster);
        expect(reading.named).toEqual([{ id: 1, attended: false }]);
    });

    it('matches without accents or capitals', () => {
        const reading = resolveRollCall({ present: ['santiago bonilla'] }, 'santiago bonilla ya esta', roster);
        expect(reading.named).toEqual([{ id: 5, attended: true }]);
    });

    it('asks which one when two people share the name', () => {
        const reading = resolveRollCall({ rest: 'present', absent: ['Laura'] }, 'Todos menos Laura', roster);
        expect(reading.named).toEqual([]);
        expect(reading.ambiguous).toEqual([{ mention: 'laura', attended: false, ids: [2, 3] }]);
        const marks = proposeMarks(reading, roster, {});
        expect(marks[2]).toBe(true);
        expect(resolveAmbiguity(marks, 3, false)).toMatchObject({ 2: true, 3: false });
    });

    it('reports a name nobody has', () => {
        const reading = resolveRollCall({ absent: ['Pedro'] }, 'Falta Pedro', roster);
        expect(reading.unknown).toEqual([{ mention: 'pedro', attended: false }]);
    });

    it('leaves a person named as both here and missing for the organizer', () => {
        const reading = resolveRollCall({ present: ['Ana'], absent: ['Ana'] }, 'Ana llegó, no, Ana falta', roster);
        expect(reading.named).toEqual([]);
    });

    it('survives a malformed answer', () => {
        expect(resolveRollCall({ present: 'Ana' as never, absent: [3 as never] }, 'Ana', roster)).toEqual({ rest: null, named: [], ambiguous: [], unknown: [] });
    });
});

describe('the sample sentences', () => {
    it('grade perfectly when the model answers as expected', () => {
        for (const sample of ROLL_CALL_SAMPLES) {
            const reading = resolveRollCall(
                { rest: sample.rest ?? null, present: sample.here ?? [], absent: sample.missing ?? [] },
                sample.phrase,
                SAMPLE_ROSTER,
            );
            // The expected names are written as in the roster; nicknames and lowercase come from the sentence.
            if (!/santi |cami|sebastian y|sebastian and/i.test(sample.phrase)) {
                expect({ phrase: sample.phrase, ...checkRollCall(sample, reading) }).toEqual({ phrase: sample.phrase, failures: [], unplaced: [] });
            }
        }
    });

    it('grade missed, invented and wrong marks', () => {
        const sample = ROLL_CALL_SAMPLES[0]; // todos menos Mateo y Laura
        const reading = resolveRollCall({ rest: 'present', present: ['Laura'] }, sample.phrase, SAMPLE_ROSTER);
        // Laura's side comes from the sentence ("menos"), so only the unnamed Mateo is wrong.
        expect(checkRollCall(sample, reading).failures).toEqual([{ name: 'Mateo', failure: 'wrong' }]);
        // A model that finds no names misses everyone the sentence names.
        const named = ROLL_CALL_SAMPLES[5]; // Llegaron Daniela y Carolina, Sebastián no viene
        expect(checkRollCall(named, resolveRollCall({}, named.phrase, SAMPLE_ROSTER)).failures).toEqual([
            { name: 'Daniela', failure: 'missed' },
            { name: 'Carolina', failure: 'missed' },
            { name: 'Sebastián', failure: 'missed' },
        ]);
    });
});

describe('readRollCall', () => {
    it('runs only on the phone and sends no health data', async () => {
        (generate as jest.Mock).mockResolvedValue({ text: '', json: { rest: 'present', absent: ['Mateo'] }, source: 'on_device', ms: 900 });
        const result = await readRollCall('Llegaron todos menos Mateo', roster);
        const call = (generate as jest.Mock).mock.calls[0][0];
        expect(call.mode).toBe('only_on_device');
        expect(ROLL_CALL_MODE).toBe('only_on_device');
        expect(call.system).toContain('Mateo Ardila');
        expect(call.system).not.toMatch(/sangre|blood|alerg|allerg/i);
        expect(result.reading.named).toEqual([{ id: 1, attended: false }]);
    });
});

describe('answers seen from Gemini Nano in Chrome', () => {
    // Real answers from the on-device model (22 Nov 2026), sides swapped or "null" as text.
    const cases: [string, object][] = [
        ['Llegaron todos menos Mateo y Laura', { rest: 'present', present: ['Mateo', 'Laura'], absent: null }],
        ['Solo llegaron Ana, Felipe y Camila', { rest: 'null', present: ['Ana', 'Felipe', 'Camila'], absent: ['Daniela Mosquera', 'Carolina Lozano', 'Mateo Ardila'] }],
        ['Ya llegó Santiago', { rest: 'null', present: ['Santiago'], absent: null }],
        ['Faltan Mariana y David, los demás ya están', { rest: 'null', present: [], absent: ['Mariana', 'David'] }],
        ['Llegaron Daniela y Carolina, Sebastián no viene', { rest: 'null', present: ['Daniela', 'Carolina'], absent: ['Sebastián'] }],
        ["Everyone's here except Mateo and Laura", { rest: 'present', present: ['Ana Quintero', 'Mateo Ardila', 'Laura Caicedo', 'David Perlaza'] }],
    ];
    it.each(cases)('%s', (phrase, answer) => {
        const sample = ROLL_CALL_SAMPLES.find((s) => s.phrase === phrase)!;
        const reading = resolveRollCall(answer, phrase, SAMPLE_ROSTER);
        expect(checkRollCall(sample, reading)).toEqual({ failures: [], unplaced: [] });
    });

    it('reads the side of every sample from the sentence when the model swaps them all', () => {
        for (const sample of ROLL_CALL_SAMPLES) {
            const named = [...(sample.here ?? []), ...(sample.missing ?? [])];
            // The model finds the names (as the sentence writes them) but puts them all on the wrong side.
            const written = named.map((name) => sample.phrase.split(/[\s,]+/).find((w) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').startsWith(name.slice(0, 4).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')))!);
            const swapped = { present: written.filter((_, i) => i >= (sample.here ?? []).length), absent: written.filter((_, i) => i < (sample.here ?? []).length) };
            const reading = resolveRollCall({ rest: null, ...swapped }, sample.phrase, SAMPLE_ROSTER);
            expect({ phrase: sample.phrase, ...checkRollCall(sample, reading) }).toEqual({ phrase: sample.phrase, failures: [], unplaced: [] });
        }
    });
});
