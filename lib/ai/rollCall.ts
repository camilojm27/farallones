import { z } from 'zod';
import { fold } from '../../utils/events';
import { backedBySentence, fullName, matchName, type RosterPerson } from '../trail/names';
import { generate, type AiSource, type InferenceMode } from './index';

/**
 * FARA-73 — the roll call in one sentence: "llegaron todos menos Mateo y
 * Laura". Runs only on the phone (`only_on_device`): the trail pack never
 * reaches a cloud model, not even as a fallback, and there is no override.
 *
 * The model only splits the sentence into "named as here", "named as
 * missing" and "what about everyone else". This code then checks every
 * part against the sentence: a name it never wrote, or an "everyone" it
 * never said, is dropped, and the words around each name ("menos",
 * "faltan", "no viene", "llegaron") decide its side, since the phone model
 * finds names well but sometimes swaps sides. It then matches the names to
 * the pack itself. The organizer always confirms before anything is saved.
 */

export const ROLL_CALL_MODE: InferenceMode = 'only_on_device';

export const MAX_ROLL_CALL_LENGTH = 300;

/** Names sent to the phone model as context; keeps the prompt small. */
const MAX_NAMES_IN_PROMPT = 80;

export const rollCallSchema = z.object({
    rest: z
        .string()
        .nullable()
        .optional()
        .describe(
            'What the sentence says about the people it does not name: "present" when everyone (else) is here or arrived; "absent" when only the named people are here, or nobody came; null when it says nothing about the others.',
        ),
    present: z.array(z.string()).nullable().optional().describe('Names the sentence says are here or arrived, written exactly as in the sentence.'),
    absent: z
        .array(z.string())
        .nullable()
        .optional()
        .describe('Names the sentence says are missing, did not come or have not arrived yet, written exactly as in the sentence.'),
});

export type RawRollCall = z.infer<typeof rollCallSchema>;

export type RestOfGroup = 'present' | 'absent' | null;

export interface RollCallReading {
    /** What happens to everyone the sentence does not name. */
    rest: RestOfGroup;
    /** People the sentence named, matched to the pack. */
    named: { id: number; attended: boolean }[];
    /** A name that fits more than one person: the organizer picks. */
    ambiguous: { mention: string; attended: boolean; ids: number[] }[];
    /** A name nobody in the pack has. */
    unknown: { mention: string; attended: boolean }[];
}

export function buildRollCallSystem(roster: RosterPerson[]): string {
    const names = roster
        .slice(0, MAX_NAMES_IN_PROMPT)
        .map((person) => fullName(person))
        .filter(Boolean);
    return [
        'You read a roll call taken by the organizer of a group outing at the meeting point.',
        `The people registered are: ${names.join(', ')}.`,
        'From the sentence, list the names it says are here (present) and the names it says are missing (absent), copied exactly as the sentence writes them, never completed from the list.',
        'rest: "present" when the sentence says everyone or everyone else arrived ("all here except Mateo", "llegaron todos menos Laura", "solo falta Ana"); "absent" when it says only the named people arrived or nobody came ("solo llegaron Ana y Felipe", "only Mateo is here"); null otherwise.',
        'Never invent a name. A name the sentence does not write goes in no list.',
        'Sentence:',
    ].join('\n');
}

/** Words that back an "everyone (else) is here". */
const REST_PRESENT = /\b(todos|todas|todo el (mundo|grupo)|completos|completas|los demas|las demas|el resto|everyone|everybody|all|the rest|everyone else)\b|\bsolo faltan?\b|\bonly\b.*\b(missing|absent|not here)\b/;
/** Words that back an "only the named ones are here", or "nobody came". */
const REST_ABSENT = /\b(solo|solamente|unicamente|only|just)\b.*\b(lleg\w*|vin\w*|vino|estan?|esta|here|came|arrived|showed|made it|turned up)\b|\b(nadie|ninguno|no one|nobody)\b/;
/** Sentences whose words settle the rest of the group even when the model does not. */
const SURELY_PRESENT = /\bsolo faltan?\b|\bonly\b.*\b(missing|absent)\b/;
const SURELY_ABSENT = /\b(nadie|ninguno|no one|nobody)\b|\b(solo|solamente|unicamente|only)\b.*\b(llegaron|llego|vinieron|vino|estan|here|came|arrived|showed up|made it|turned up)\b/;
const SURELY_EVERYONE = /\b(todos|todas|todo el (mundo|grupo)|los demas|las demas|el resto|everyone|everybody|all|the rest)\b/;

/**
 * What the sentence says about the people it does not name. Unmistakable
 * words decide ("solo falta", "nadie", "solo llegaron", "todos"); otherwise
 * the model's answer counts only when the sentence has a word that backs it.
 */
function backedRest(rest: unknown, sentence: string): RestOfGroup {
    // "Santiago just got here": "just" before an arrival verb means "a moment
    // ago", not "only", so it says nothing about the others.
    const folded = fold(sentence).replace(/\bjust (?=(got|arrived|came|showed|made|turned)\b)/g, '');
    if (SURELY_PRESENT.test(folded)) return 'present';
    if (SURELY_ABSENT.test(folded)) return 'absent';
    if (SURELY_EVERYONE.test(folded)) return 'present';
    if (rest === 'present' && REST_PRESENT.test(folded)) return 'present';
    if (rest === 'absent' && REST_ABSENT.test(folded)) return 'absent';
    return null;
}

/** "menos Mateo", "except Laura": a name after one of these is missing. */
const EXCEPTION_WORDS = new Set(['menos', 'excepto', 'salvo', 'except', 'excepting', 'aparte']);
/** A clause with one of these says someone is missing; it outweighs an arrival word ("no ha llegado"). */
const MISSING_WORDS = new Set(['no', 'not', 'falta', 'faltan', 'faltaba', 'faltaban', 'ausente', 'ausentes', 'missing', 'absent', 'isn', 'aren', 'hasn', 'haven', 'didn', 'wasn', 'weren', 'won']);
/** A clause with one of these says someone arrived. "Viene" is on the way, not here. */
const HERE_WORDS = /^(lleg\w*|vino|vinieron|vinimos|esta|estan|estamos|aqui|presente|presentes|here|arrived|came|made|got|present|showed)$/;

type Side = 'here' | 'missing' | null;

/**
 * Which side of the roll call the sentence puts a name on, read from the
 * words around it. The phone model reliably finds the names but sometimes
 * swaps the sides ("todos menos Mateo" with Mateo as here), so the sentence
 * decides and the model's side is only the fallback.
 */
export function sideInSentence(name: string, sentence: string): Side {
    const prepared = fold(sentence)
        // "everyone but Natalia" is an exception; any other "but" joins two clauses.
        .replace(/\b(everyone|everybody|all|todos|todas)\s+but\b/g, '$1 except');
    const clauses = prepared.split(/[,.;:!?]+|\s(?:but|pero|y ya|and now)\s/).map((clause) => clause.split(/[^a-z0-9]+/).filter(Boolean));
    const first = name.split(' ')[0];
    const polarity = (words: string[]): Side =>
        words.some((w) => MISSING_WORDS.has(w)) ? 'missing' : words.some((w) => HERE_WORDS.test(w)) ? 'here' : null;

    const sideAt = (at: number): Side => {
        const words = clauses[at];
        if (words.slice(0, words.indexOf(first)).some((w) => EXCEPTION_WORDS.has(w))) return 'missing';
        const own = polarity(words);
        if (own) return own;
        // A bare list of names ("Ana, Felipe y Camila llegaron") takes the side of the next or previous clause.
        for (const neighbour of [clauses[at + 1], clauses[at - 1]]) {
            if (!neighbour || neighbour.some((w) => EXCEPTION_WORDS.has(w))) continue;
            const side = polarity(neighbour);
            if (side) return side;
        }
        return null;
    };

    // Said twice on different sides ("Ana llegó, no, Ana falta"): the sentence does not settle it.
    const sides = new Set(clauses.flatMap((words, at) => (words.includes(first) ? [sideAt(at)] : [])));
    return sides.size === 1 ? [...sides][0] : null;
}

function names(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/** Checks the model's answer against the sentence and matches the names to the pack. */
export function resolveRollCall(raw: RawRollCall, sentence: string, roster: RosterPerson[]): RollCallReading {
    const reading: RollCallReading = { rest: backedRest(raw.rest, sentence), named: [], ambiguous: [], unknown: [] };
    const seen = new Map<number, boolean>();
    const conflicted = new Set<number>();

    const mentions = [
        ...names(raw.present).map((mention) => ({ mention, attended: true })),
        ...names(raw.absent).map((mention) => ({ mention, attended: false })),
    ];
    const asked = new Set<string>();
    for (const { mention, attended: modelSaid } of mentions) {
        const said = backedBySentence(mention, sentence);
        if (!said) continue;
        const side = sideInSentence(said, sentence);
        const attended = side ? side === 'here' : modelSaid;
        const match = matchName(said, roster);
        if (match.kind === 'one') {
            const before = seen.get(match.id);
            if (before !== undefined && before !== attended) conflicted.add(match.id);
            seen.set(match.id, attended);
        } else {
            const key = `${said}|${attended}`;
            if (asked.has(key)) continue;
            asked.add(key);
            if (match.kind === 'ambiguous') reading.ambiguous.push({ mention: said, attended, ids: match.ids });
            else reading.unknown.push({ mention: said, attended });
        }
    }

    for (const [id, attended] of seen) {
        // Named as here and as missing: the organizer decides by hand.
        if (!conflicted.has(id)) reading.named.push({ id, attended });
    }
    return reading;
}

export type Marks = Record<number, boolean | null>;

/**
 * The marks the reading proposes, on top of the current ones: "everyone
 * else" first, then each named person. People in an ambiguous mention keep
 * the "everyone else" value until the organizer picks.
 */
export function proposeMarks(reading: RollCallReading, roster: RosterPerson[], current: Marks): Marks {
    const next: Marks = { ...current };
    if (reading.rest) {
        for (const person of roster) next[person.id] = reading.rest === 'present';
    }
    for (const { id, attended } of reading.named) next[id] = attended;
    return next;
}

/** Applies the organizer's pick for an ambiguous mention. */
export function resolveAmbiguity(marks: Marks, pickedId: number, attended: boolean): Marks {
    return { ...marks, [pickedId]: attended };
}

export interface RollCallResult {
    reading: RollCallReading;
    source: AiSource;
    ms: number;
}

/** Reads one roll-call sentence on the phone. Throws `AiError`. */
export async function readRollCall(sentence: string, roster: RosterPerson[]): Promise<RollCallResult> {
    const text = sentence.trim().slice(0, MAX_ROLL_CALL_LENGTH);
    const result = await generate({
        prompt: text,
        system: buildRollCallSystem(roster),
        mode: ROLL_CALL_MODE,
        schema: rollCallSchema,
    });
    return { reading: resolveRollCall(result.json ?? {}, text, roster), source: result.source, ms: result.ms };
}
