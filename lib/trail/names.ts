import { fold } from '../../utils/events';

/**
 * FARA-73 — matching a name said in a sentence ("Mateo", "Laura C",
 * "Santi") to the people in the trail pack. The model only reads the
 * sentence; this code decides who is who, without accents or capitals.
 *
 * - Every word of the mention must match a word of the person's full name:
 *   exactly, as the start of it (three letters or more: "Santi" →
 *   Santiago), or as an initial after the first word ("Laura C").
 * - Exact matches beat partial ones, so "Ana" is Ana and not Anabel.
 * - When two people still fit, the caller asks which one.
 */

export interface RosterPerson {
    id: number;
    firstName: string | null;
    lastName: string | null;
}

export type NameMatch =
    | { kind: 'one'; id: number }
    | { kind: 'ambiguous'; ids: number[] }
    | { kind: 'none' };

/** Words that are never part of a name in a roll-call sentence. */
const NOT_NAMES = new Set(['el', 'la', 'los', 'las', 'de', 'del', 'y', 'e', 'and', 'the', 'a', 'don', 'dona', 'senor', 'senora', 'mr', 'mrs', 'ms']);

/** A text as accent-free lowercase words. */
export function words(text: string | null | undefined): string[] {
    return fold(text ?? '')
        .split(/[^a-z0-9]+/)
        .filter(Boolean);
}

export function fullName(person: Pick<RosterPerson, 'firstName' | 'lastName'>): string {
    return [person.firstName, person.lastName].filter(Boolean).join(' ').trim();
}

const MIN_PREFIX = 3;

/** 2 = every word exact, 1 = some word partial or an initial, 0 = no match. */
function tier(mention: string[], person: string[]): 0 | 1 | 2 {
    const free = [...person];
    let exact = true;
    for (let i = 0; i < mention.length; i++) {
        const word = mention[i];
        let at = free.indexOf(word);
        if (at === -1) {
            exact = false;
            at = free.findIndex(
                (candidate) =>
                    (word.length >= MIN_PREFIX && candidate.startsWith(word)) ||
                    // "Laura C": a single letter is an initial, never the first word.
                    (i > 0 && word.length === 1 && candidate.startsWith(word)),
            );
        }
        if (at === -1) return 0;
        free.splice(at, 1);
    }
    return exact ? 2 : 1;
}

/** Who in the roster a mention refers to. */
export function matchName(mention: string, roster: RosterPerson[]): NameMatch {
    const said = words(mention).filter((word) => !NOT_NAMES.has(word));
    if (!said.length) return { kind: 'none' };
    const byTier: Record<1 | 2, number[]> = { 1: [], 2: [] };
    for (const person of roster) {
        const level = tier(said, words(fullName(person)));
        if (level) byTier[level].push(person.id);
    }
    const ids = byTier[2].length ? byTier[2] : byTier[1];
    if (ids.length === 1) return { kind: 'one', id: ids[0] };
    if (ids.length > 1) return { kind: 'ambiguous', ids };
    return { kind: 'none' };
}

/**
 * The part of a name the sentence actually wrote. A model that answers
 * "Mateo Ardila" when the sentence said "Mateo" gets "Mateo"; a name the
 * sentence never wrote comes back empty, so nothing is invented.
 */
export function backedBySentence(mention: string, sentence: string): string {
    const said = new Set(words(sentence));
    return words(mention)
        .filter((word) => said.has(word) && !NOT_NAMES.has(word))
        .join(' ');
}

/** People whose name contains the search, for the manual list's search box. */
export function searchRoster<T extends RosterPerson>(roster: T[], search: string): T[] {
    const query = words(search);
    if (!query.length) return roster;
    return roster.filter((person) => {
        const name = words(fullName(person));
        return query.every((word) => name.some((part) => part.startsWith(word)));
    });
}
