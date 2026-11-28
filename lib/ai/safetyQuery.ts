import { z } from 'zod';
import type { TrailAttendee } from '../../types';
import { fold } from '../../utils/events';
import { backedBySentence, fullName, matchName, type RosterPerson } from '../trail/names';
import { generate, type AiSource, type InferenceMode } from './index';

/**
 * FARA-73 — quick safety questions on the trail: "¿quién es alérgico?",
 * "¿qué tipo de sangre tiene Laura?". Only on the phone (`only_on_device`).
 *
 * The model only works out what is asked (which piece of data, about whom).
 * It never sees the health data and never writes an answer: `answerSafety`
 * builds the answer from the pack, with each value exactly as stored.
 */

export const SAFETY_MODE: InferenceMode = 'only_on_device';

export const MAX_QUESTION_LENGTH = 200;

export const SAFETY_FIELDS = ['allergies', 'blood_type', 'emergency_contact', 'phone', 'health_coverage'] as const;
export type SafetyField = (typeof SAFETY_FIELDS)[number];

export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

export const safetyQuerySchema = z.object({
    field: z
        .string()
        .nullable()
        .optional()
        .describe(`What the question asks for: one of ${SAFETY_FIELDS.join(', ')}. null if it asks for none of them.`),
    person: z
        .string()
        .nullable()
        .optional()
        .describe('The name of the person asked about, written exactly as in the question. null when the question is about everyone ("who is allergic?").'),
    blood_type: z
        .string()
        .nullable()
        .optional()
        .describe(`When the question looks for people with one blood type, that type as ${BLOOD_TYPES.join(', ')}. Otherwise null.`),
});

export type RawSafetyQuery = z.infer<typeof safetyQuerySchema>;

export function buildSafetySystem(): string {
    return [
        'You read a question from the organizer of a group outing about the safety data of the people on it.',
        'allergies: allergies or what someone is allergic to. blood_type: blood type or RH. emergency_contact: who to call or notify if something happens to someone, their family or emergency contact. phone: the person\'s own phone number. health_coverage: health insurance or EPS.',
        'Copy the name exactly as written. Never invent a name, a field or a blood type the question does not state.',
        'Question:',
    ].join('\n');
}

/** Words that back each field. The model's choice must be one of these. */
const FIELD_CUES: Record<SafetyField, RegExp> = {
    allergies: /\b(alerg\w*|allerg\w*)\b/,
    blood_type: /\b(sangre|sanguine\w*|rh|blood|o\s*(negativ|positiv|neg|pos|[+-]))|\b(a|b|ab|o)\s*[+-]/,
    emergency_contact: /\b(emergencia\w*|emergency|contacto|contact|familia\w*|family|avis\w*|notify|acudiente|le pasa algo|si (algo|le) pasa|accidente|accident|if something happens)\b/,
    phone: /\b(telefono|celular|cel|numero|movil|phone|number|cell|llam\w*|call|whatsapp)\b/,
    health_coverage: /\b(eps|seguro|cobertura|salud|prepagada|insurance|coverage|health plan)\b/,
};

/** A blood type written in the question ("O negativo", "O-", "AB positivo"), or null. */
export function bloodTypeIn(question: string): string | null {
    const folded = fold(question).replace(/\s+/g, ' ');
    const match = folded.match(/\b(ab|a|b|o)\s*(\+|-|positiv[oa]s?|negativ[oa]s?|pos(itive)?|neg(ative)?)(?=\s|$|[^a-z])/);
    if (!match) return null;
    const sign = match[2].startsWith('+') || match[2].startsWith('pos') ? '+' : '-';
    return `${match[1].toUpperCase()}${sign}`;
}

export type SafetyQuery =
    | { kind: 'not_understood' }
    | { kind: 'unknown_person'; field: SafetyField; mention: string }
    | { kind: 'ask'; field: SafetyField; ids: number[] | null; bloodType: string | null };

/** Words a model may copy into the person slot that name nobody. */
const NOT_A_PERSON = /^(quien(es)?|who|alguien|someone|anyone|nadie|nobody|todos|everyone)$/;

/** Checks the model's reading against the question and matches the person to the pack. */
export function resolveSafetyQuery(raw: RawSafetyQuery, question: string, roster: RosterPerson[]): SafetyQuery {
    const folded = fold(question);
    const cued = SAFETY_FIELDS.filter((field) => FIELD_CUES[field].test(folded));
    let field = (SAFETY_FIELDS as readonly string[]).includes(raw.field ?? '') ? (raw.field as SafetyField) : null;
    // A field the question gives no word for is a guess; one cue alone settles it.
    if (field && cued.length && !cued.includes(field)) field = cued.length === 1 ? cued[0] : null;
    if (!field && cued.length === 1) field = cued[0];
    if (!field) return { kind: 'not_understood' };

    let said = typeof raw.person === 'string' ? backedBySentence(raw.person, question) : '';
    // Seen from Apple's on-device model: "O negativo" or "quién" as the person.
    if (said && (bloodTypeIn(said) || NOT_A_PERSON.test(fold(said)))) said = '';
    let ids: number[] | null = null;
    if (said) {
        const match = matchName(said, roster);
        // Two people with that name: in an emergency, show both rather than ask.
        if (match.kind === 'one') ids = [match.id];
        else if (match.kind === 'ambiguous') ids = match.ids;
        else return { kind: 'unknown_person', field, mention: said };
    }

    // The type searched for is read from the question itself, never from the model.
    const bloodType = field === 'blood_type' && !ids ? bloodTypeIn(question) : null;
    return { kind: 'ask', field, ids, bloodType };
}

export interface SafetyRow {
    attendeeId: number;
    name: string;
    /** The stored value as text, or null when the person did not share it. */
    value: string | null;
    /** A number to call from the answer, when the field is a phone. */
    phone: string | null;
}

export type SafetyAnswer =
    | { kind: 'not_understood' }
    | { kind: 'unknown_person'; field: SafetyField; mention: string }
    | { kind: 'rows'; field: SafetyField; rows: SafetyRow[]; bloodType: string | null; withoutData: number };

function valueOf(attendee: TrailAttendee, field: SafetyField): { value: string | null; phone: string | null } {
    switch (field) {
        case 'allergies':
            return { value: attendee.allergies.length ? attendee.allergies.join(', ') : null, phone: null };
        case 'blood_type':
            return { value: attendee.blood_type, phone: null };
        case 'health_coverage':
            return { value: attendee.health_coverage, phone: null };
        case 'phone':
            return { value: attendee.phone_number, phone: attendee.phone_number };
        case 'emergency_contact': {
            const contact = attendee.emergency_contact;
            if (!contact) return { value: null, phone: null };
            const who = [contact.name, contact.relationship ? `(${contact.relationship})` : null].filter(Boolean).join(' ');
            return { value: [who, contact.phone].filter(Boolean).join(', ') || null, phone: contact.phone };
        }
    }
}

const personOf = (attendee: TrailAttendee): RosterPerson => ({ id: attendee.attendee_id, firstName: attendee.first_name, lastName: attendee.last_name });

/**
 * The answer, built only from the pack. About one person: their value, or
 * that they did not share it. About everyone: allergies and a blood type
 * list only the people who have it; other fields list everyone.
 */
export function answerSafety(query: SafetyQuery, attendees: TrailAttendee[]): SafetyAnswer {
    if (query.kind !== 'ask') return query;
    const asked = query.ids ? attendees.filter((attendee) => query.ids!.includes(attendee.attendee_id)) : attendees;
    let rows: SafetyRow[] = asked.map((attendee) => ({ attendeeId: attendee.attendee_id, name: fullName(personOf(attendee)), ...valueOf(attendee, query.field) }));
    let withoutData = 0;
    if (!query.ids) {
        const filtered =
            query.field === 'allergies'
                ? rows.filter((row) => row.value !== null)
                : query.bloodType
                  ? rows.filter((row) => row.value?.toUpperCase().replace(/\s/g, '') === query.bloodType)
                  : rows;
        withoutData = query.field === 'allergies' ? rows.length - filtered.length : 0;
        rows = filtered;
    }
    return { kind: 'rows', field: query.field, rows, bloodType: query.bloodType, withoutData };
}

export interface SafetyResult {
    answer: SafetyAnswer;
    source: AiSource;
    ms: number;
}

/** Works out what a safety question asks, on the phone. Throws `AiError`. */
export async function readSafetyQuery(question: string, roster: RosterPerson[]): Promise<{ query: SafetyQuery; source: AiSource; ms: number }> {
    const text = question.trim().slice(0, MAX_QUESTION_LENGTH);
    const result = await generate({ prompt: text, system: buildSafetySystem(), mode: SAFETY_MODE, schema: safetyQuerySchema });
    return { query: resolveSafetyQuery(result.json ?? {}, text, roster), source: result.source, ms: result.ms };
}

/** Reads one safety question on the phone and answers it from the pack. Throws `AiError`. */
export async function askSafety(question: string, attendees: TrailAttendee[]): Promise<SafetyResult> {
    const { query, source, ms } = await readSafetyQuery(question, attendees.map(personOf));
    return { answer: answerSafety(query, attendees), source, ms };
}
