import { backedBySentence, matchName, searchRoster, type RosterPerson } from '../names';

const roster: RosterPerson[] = [
    { id: 1, firstName: 'Mateo', lastName: 'Ardila' },
    { id: 2, firstName: 'Laura', lastName: 'Caicedo' },
    { id: 3, firstName: 'Laura', lastName: 'Gómez' },
    { id: 4, firstName: 'Sebastián', lastName: 'Mina' },
    { id: 5, firstName: 'Santiago', lastName: 'Bonilla' },
    { id: 6, firstName: 'Ana', lastName: 'Quintero' },
    { id: 7, firstName: 'Anabel', lastName: 'Ruiz' },
    { id: 8, firstName: 'Julián', lastName: 'Vélez' },
    { id: 9, firstName: 'Juliana', lastName: 'Escobar' },
];

describe('matchName', () => {
    it('ignores accents and capitals', () => {
        expect(matchName('sebastian', roster)).toEqual({ kind: 'one', id: 4 });
        expect(matchName('SEBASTIÁN MINA', roster)).toEqual({ kind: 'one', id: 4 });
        expect(matchName('Julian', roster)).toEqual({ kind: 'one', id: 8 });
    });

    it('takes the start of a name as a nickname', () => {
        expect(matchName('Santi', roster)).toEqual({ kind: 'one', id: 5 });
        expect(matchName('Seba', roster)).toEqual({ kind: 'one', id: 4 });
    });

    it('prefers an exact name over a partial one', () => {
        expect(matchName('Ana', roster)).toEqual({ kind: 'one', id: 6 });
    });

    it('asks when two people fit', () => {
        expect(matchName('Laura', roster)).toEqual({ kind: 'ambiguous', ids: [2, 3] });
        expect(matchName('Juli', roster)).toEqual({ kind: 'ambiguous', ids: [8, 9] });
    });

    it('settles two people with a last name or its initial', () => {
        expect(matchName('Laura Gómez', roster)).toEqual({ kind: 'one', id: 3 });
        expect(matchName('Laura C', roster)).toEqual({ kind: 'one', id: 2 });
    });

    it('never matches on fewer than three letters or an unknown name', () => {
        expect(matchName('Ma', roster)).toEqual({ kind: 'none' });
        expect(matchName('Pedro', roster)).toEqual({ kind: 'none' });
        expect(matchName('la', roster)).toEqual({ kind: 'none' });
    });
});

describe('backedBySentence', () => {
    it('keeps only what the sentence wrote', () => {
        expect(backedBySentence('Mateo Ardila', 'llegaron todos menos Mateo')).toBe('mateo');
        expect(backedBySentence('Laura', 'llegaron todos menos Mateo')).toBe('');
    });
});

describe('searchRoster', () => {
    it('finds by the start of any name, without accents', () => {
        expect(searchRoster(roster, 'jul').map((p) => p.id)).toEqual([8, 9]);
        expect(searchRoster(roster, 'gomez').map((p) => p.id)).toEqual([3]);
        expect(searchRoster(roster, '')).toHaveLength(roster.length);
    });
});
