import { themes } from '../../../theme/tokens';
import {
    dateBlockParts,
    MAX_SEAT_MARKS,
    ridgeColorway,
    seatMarks,
    stampSpec,
    type StampKind,
} from '../logic';

import en from '../../../i18n/locales/en.json';
import es from '../../../i18n/locales/es.json';

/** A local wall-clock time, so the test reads the same in any time zone. */
const local = (year: number, monthIndex: number, day: number, hour = 7) =>
    new Date(year, monthIndex, day, hour, 0, 0).toISOString();

describe('dateBlockParts', () => {
    it('reads month and day in Spanish', () => {
        const parts = dateBlockParts(local(2026, 10, 23), 'es');

        expect(parts?.month).toBe('NOV');
        expect(parts?.day).toBe('23');
        expect(parts?.label).toMatch(/23/);
        expect(parts?.label.toLowerCase()).toContain('noviembre');
    });

    it('reads month and day in English', () => {
        const parts = dateBlockParts(local(2026, 11, 7), 'en');

        expect(parts?.month).toBe('DEC');
        expect(parts?.day).toBe('7');
        expect(parts?.label).toContain('December');
    });

    it('keeps the month to three letters with no period', () => {
        // Spanish locales shorten September to "sept." and others add a dot.
        const months = Array.from({ length: 12 }, (_, m) => dateBlockParts(local(2026, m, 10), 'es')?.month);

        months.forEach((month) => expect(month).toMatch(/^[A-ZÁÉÍÓÚÑ]{3}$/));
        expect(months[0]).toBe('ENE');
        expect(months[7]).toBe('AGO');
        expect(months[8]).toBe('SEP');
        expect(months[11]).toBe('DIC');
    });

    it('does not pad the day', () => {
        expect(dateBlockParts(local(2026, 0, 3), 'en')?.day).toBe('3');
    });

    it('falls back to Spanish for an unknown language', () => {
        expect(dateBlockParts(local(2026, 0, 3), 'pt')?.month).toBe('ENE');
    });

    it('returns null for an unreadable date', () => {
        expect(dateBlockParts('not a date', 'es')).toBeNull();
    });
});

describe('stampSpec', () => {
    const kinds: StampKind[] = ['going', 'waitlist', 'pending'];

    it('leans each state its own way, per the guide', () => {
        expect(stampSpec('going').rotation).toBe(-9);
        expect(stampSpec('waitlist').rotation).toBe(6);
        expect(stampSpec('pending').rotation).toBe(-6);
    });

    it('paints "going" in Ají, the waitlist in Alba and pending in Montaña', () => {
        expect(stampSpec('going').fill).toBe('spice');
        expect(stampSpec('waitlist').fill).toBe('action');
        expect(stampSpec('pending').fill).toBe('stampPending');
        (['light', 'dark'] as const).forEach((mode) => {
            expect(themes[mode].stampPending).toBe('#6B4C9A');
        });
    });

    it.each(['going', 'waitlist'] as const)('%s prints in Noche in both modes', (kind) => {
        (['light', 'dark'] as const).forEach((mode) => {
            expect(themes[mode][stampSpec(kind).ink]).toBe('#1A1226');
        });
    });

    it('pending prints in white on Montaña in both modes', () => {
        (['light', 'dark'] as const).forEach((mode) => {
            expect(themes[mode][stampSpec('pending').ink]).toBe('#FFFFFF');
        });
    });

    it.each(kinds)('%s has a label in both catalogs', (kind) => {
        const key = stampSpec(kind).labelKey.split('.').pop() as keyof typeof es.brand.stamp;

        expect(stampSpec(kind).labelKey).toBe(`brand.stamp.${kind}`);
        expect(es.brand.stamp[key]).toBeTruthy();
        expect(en.brand.stamp[key]).toBeTruthy();
    });

    it('reads Voy in Spanish and Going in English', () => {
        expect(es.brand.stamp.going).toBe('Voy');
        expect(en.brand.stamp.going).toBe('Going');
    });
});

describe('seatMarks', () => {
    it('draws one mark per seat up to the cap', () => {
        expect(seatMarks(16, 20)).toEqual({ filled: 16, total: 20 });
        expect(seatMarks(0, 12)).toEqual({ filled: 0, total: 12 });
        expect(seatMarks(40, 40)).toEqual({ filled: 40, total: 40 });
    });

    it('groups large events into 40 proportional marks', () => {
        expect(seatMarks(50, 100)).toEqual({ filled: 20, total: MAX_SEAT_MARKS });
        expect(seatMarks(150, 200)).toEqual({ filled: 30, total: MAX_SEAT_MARKS });
    });

    it('never hides the first person or the last free seat', () => {
        expect(seatMarks(1, 500)?.filled).toBe(1);
        expect(seatMarks(499, 500)?.filled).toBe(MAX_SEAT_MARKS - 1);
        expect(seatMarks(500, 500)?.filled).toBe(MAX_SEAT_MARKS);
    });

    it('clamps counts outside the range', () => {
        expect(seatMarks(25, 20)).toEqual({ filled: 20, total: 20 });
        expect(seatMarks(-3, 20)).toEqual({ filled: 0, total: 20 });
    });

    it('draws nothing without a seat limit', () => {
        expect(seatMarks(12, null)).toBeNull();
        expect(seatMarks(12, undefined)).toBeNull();
        expect(seatMarks(0, 0)).toBeNull();
    });
});

describe('ridgeColorway', () => {
    it('cycles through Alba, Ají and light Montaña', () => {
        expect([0, 1, 2, 3, 4, 5].map(ridgeColorway)).toEqual(['action', 'spice', 'brand', 'action', 'spice', 'brand']);
    });

    it('gives the same event the same sky every time', () => {
        expect(ridgeColorway(1234)).toBe(ridgeColorway(1234));
    });

    it('handles negative, fractional and missing seeds', () => {
        expect(ridgeColorway(-4)).toBe(ridgeColorway(4));
        expect(ridgeColorway(7.9)).toBe(ridgeColorway(7));
        expect(ridgeColorway(Number.NaN)).toBe('action');
    });
});
