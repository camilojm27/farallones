import type { RosterPerson } from '../trail/names';
import { proposeMarks, type RollCallReading } from './rollCall';
import type { SafetyField, SafetyQuery } from './safetyQuery';

/**
 * FARA-73 — the sentences Modo Sendero must get right, for the AI
 * diagnostics screen: ten roll calls and five safety questions in Spanish,
 * the same in English. They run against a made-up roster (the names of the
 * showcase outing, no health data), always on the phone.
 *
 * A roll call is graded person by person from an empty list: right, missed
 * (should have been marked), invented (marked without the sentence saying
 * so) or wrong (here instead of missing, or the reverse). Nicknames ("Santi"),
 * missing accents and lowercase are part of the set on purpose.
 */

export const SAMPLE_ROSTER: RosterPerson[] = [
    ['Ana', 'Quintero'],
    ['Daniela', 'Mosquera'],
    ['Carolina', 'Lozano'],
    ['Mateo', 'Ardila'],
    ['Laura', 'Caicedo'],
    ['Santiago', 'Bonilla'],
    ['Camila', 'Zúñiga'],
    ['Felipe', 'Arango'],
    ['Mariana', 'Ospina'],
    ['Sebastián', 'Mina'],
    ['Natalia', 'Hurtado'],
    ['David', 'Perlaza'],
].map(([firstName, lastName], index) => ({ id: index + 1, firstName, lastName }));

const idOf = (firstName: string) => SAMPLE_ROSTER.find((p) => p.firstName === firstName)!.id;

export interface RollCallSample {
    lang: 'es' | 'en';
    phrase: string;
    /** Everyone not listed is expected to stay unmarked, unless `rest` says otherwise. */
    here?: string[];
    missing?: string[];
    rest?: 'present' | 'absent';
}

const es = (phrase: string, expect: Omit<RollCallSample, 'lang' | 'phrase'>): RollCallSample => ({ lang: 'es', phrase, ...expect });
const en = (phrase: string, expect: Omit<RollCallSample, 'lang' | 'phrase'>): RollCallSample => ({ lang: 'en', phrase, ...expect });

export const ROLL_CALL_SAMPLES: RollCallSample[] = [
    es('Llegaron todos menos Mateo y Laura', { rest: 'present', missing: ['Mateo', 'Laura'] }),
    es('Solo llegaron Ana, Felipe y Camila', { rest: 'absent', here: ['Ana', 'Felipe', 'Camila'] }),
    es('Ya llegó Santiago', { here: ['Santiago'] }),
    es('Faltan Mariana y David, los demás ya están', { rest: 'present', missing: ['Mariana', 'David'] }),
    es('Ya estamos todos', { rest: 'present' }),
    es('Llegaron Daniela y Carolina, Sebastián no viene', { here: ['Daniela', 'Carolina'], missing: ['Sebastián'] }),
    es('Están todos excepto Natalia', { rest: 'present', missing: ['Natalia'] }),
    es('Santi y Cami ya llegaron', { here: ['Santiago', 'Camila'] }),
    es('No ha llegado nadie todavía', { rest: 'absent' }),
    es('sebastian y ana llegaron, falta laura', { here: ['Sebastián', 'Ana'], missing: ['Laura'] }),

    en("Everyone's here except Mateo and Laura", { rest: 'present', missing: ['Mateo', 'Laura'] }),
    en('Only Ana, Felipe and Camila made it', { rest: 'absent', here: ['Ana', 'Felipe', 'Camila'] }),
    en('Santiago just got here', { here: ['Santiago'] }),
    en('Mariana and David are missing, the rest are here', { rest: 'present', missing: ['Mariana', 'David'] }),
    en("We're all here", { rest: 'present' }),
    en("Daniela and Carolina are here, Sebastián isn't coming", { here: ['Daniela', 'Carolina'], missing: ['Sebastián'] }),
    en('Everybody but Natalia', { rest: 'present', missing: ['Natalia'] }),
    en('Santi and Cami are here', { here: ['Santiago', 'Camila'] }),
    en('Nobody has arrived yet', { rest: 'absent' }),
    en('sebastian and ana arrived, laura is missing', { here: ['Sebastián', 'Ana'], missing: ['Laura'] }),
];

export type RollCallFailure = 'missed' | 'invented' | 'wrong';

export interface RollCallCheck {
    /** People graded wrong, with how. */
    failures: { name: string; failure: RollCallFailure }[];
    /** Names the reading could not place (ambiguous or unknown). */
    unplaced: string[];
}

export function expectedMarks(sample: RollCallSample): Record<number, boolean | null> {
    const marks: Record<number, boolean | null> = {};
    for (const person of SAMPLE_ROSTER) marks[person.id] = sample.rest ? sample.rest === 'present' : null;
    for (const name of sample.here ?? []) marks[idOf(name)] = true;
    for (const name of sample.missing ?? []) marks[idOf(name)] = false;
    return marks;
}

export function checkRollCall(sample: RollCallSample, reading: RollCallReading): RollCallCheck {
    const expected = expectedMarks(sample);
    const got = proposeMarks(reading, SAMPLE_ROSTER, {});
    const failures: RollCallCheck['failures'] = [];
    for (const person of SAMPLE_ROSTER) {
        const want = expected[person.id] ?? null;
        const have = got[person.id] ?? null;
        if (want === have) continue;
        const failure: RollCallFailure = have === null ? 'missed' : want === null ? 'invented' : 'wrong';
        failures.push({ name: person.firstName!, failure });
    }
    return { failures, unplaced: [...reading.ambiguous, ...reading.unknown].map((m) => m.mention) };
}

export interface SafetySample {
    lang: 'es' | 'en';
    question: string;
    field: SafetyField;
    /** The person asked about; omitted when the question is about everyone. */
    person?: string;
    bloodType?: string;
}

export const SAFETY_SAMPLES: SafetySample[] = [
    { lang: 'es', question: '¿Quién es alérgico?', field: 'allergies' },
    { lang: 'es', question: '¿Qué tipo de sangre tiene Laura?', field: 'blood_type', person: 'Laura' },
    { lang: 'es', question: '¿A quién llamo si a Mateo le pasa algo?', field: 'emergency_contact', person: 'Mateo' },
    { lang: 'es', question: '¿Quién tiene sangre O negativo?', field: 'blood_type', bloodType: 'O-' },
    { lang: 'es', question: '¿Cuál es el celular de Felipe?', field: 'phone', person: 'Felipe' },
    { lang: 'en', question: 'Who is allergic?', field: 'allergies' },
    { lang: 'en', question: "What's Laura's blood type?", field: 'blood_type', person: 'Laura' },
    { lang: 'en', question: 'Who do I call if something happens to Mateo?', field: 'emergency_contact', person: 'Mateo' },
    { lang: 'en', question: 'Who has O negative blood?', field: 'blood_type', bloodType: 'O-' },
    { lang: 'en', question: "What's Felipe's phone number?", field: 'phone', person: 'Felipe' },
];

export type SafetyFailure = 'field' | 'person' | 'blood_type';

/** What a reading of a safety question got wrong; empty when right. */
export function checkSafety(sample: SafetySample, query: SafetyQuery): SafetyFailure[] {
    if (query.kind === 'not_understood') return ['field'];
    const failures: SafetyFailure[] = [];
    if (query.field !== sample.field) failures.push('field');
    if (query.kind === 'unknown_person') return [...failures, 'person'];
    const wantIds = sample.person ? [idOf(sample.person)] : null;
    if (JSON.stringify(query.ids) !== JSON.stringify(wantIds)) failures.push('person');
    if ((query.bloodType ?? undefined) !== sample.bloodType) failures.push('blood_type');
    return failures;
}
