import {
    equipmentInPhrase,
    timeInPhrase,
    buildEventDraftSystem,
    draftEventFromPhrase,
    filledFields,
    normalizeDraft,
    parseMeetingPoint,
    parseTime,
    resolveDay,
    type RawEventDraft,
} from '../eventDraft';
import { checkSample, EVENT_DRAFT_SAMPLES, tallyReadings, type EventDraftSample } from '../eventDraftSamples';
import { FarallonesAi } from '../../../modules/farallones-ai';

jest.mock('../../../modules/farallones-ai', () => ({
    FarallonesAi: {
        getConfig: jest.fn(() => ({ appCheckProvider: 'debug', platform: 'android' })),
        getAvailability: jest.fn(),
        prepare: jest.fn(),
        generate: jest.fn(),
        getAppCheckDebugToken: jest.fn(),
        addListener: jest.fn(() => ({ remove: jest.fn() })),
    },
}));

const native = FarallonesAi as unknown as Record<string, jest.Mock>;

/** Saturday 21 November 2026, 10:00 on the phone's clock. */
const NOW = new Date(2026, 10, 21, 10, 0);

beforeEach(() => jest.clearAllMocks());

describe('parseTime', () => {
    it.each([
        ['06:30', { hour: 6, minute: 30 }],
        ['6:30', { hour: 6, minute: 30 }],
        ['6:30 pm', { hour: 18, minute: 30 }],
        ['2 p.m.', { hour: 14, minute: 0 }],
        ['12 am', { hour: 0, minute: 0 }],
        ['18h30', { hour: 18, minute: 30 }],
    ])('reads %s', (value, expected) => {
        expect(parseTime(value)).toEqual(expected);
    });

    it.each(['6', '25:00', '13 pm', 'temprano', null, 7])('drops %p', (value) => {
        expect(parseTime(value)).toBeNull();
    });
});

describe('parseMeetingPoint', () => {
    it('drops a destination the sentence travels to', () => {
        expect(parseMeetingPoint('Cerro de las Tres Cruces', 'Caminata fácil al Cerro de las Tres Cruces mañana')).toBeNull();
        expect(parseMeetingPoint('la laguna', 'Travesía hasta la laguna el viernes')).toBeNull();
    });

    it('drops places nobody can meet at (seen in Chrome and in the cloud)', () => {
        expect(parseMeetingPoint('la ciudad', 'Paseo en bici por la ciudad el lunes')).toBeNull();
        expect(parseMeetingPoint('Virtual', 'Reunión virtual de planeación el martes')).toBeNull();
        expect(parseMeetingPoint('Google Meet', 'Reunión por Google Meet')).toBeNull();
    });

    it('keeps a meeting place or the place where the activity happens', () => {
        expect(parseMeetingPoint('la bomba de Pance', 'al Pico de Loro, nos vemos en la bomba de Pance')).toBe('la bomba de Pance');
        expect(parseMeetingPoint('el parque', 'Yoga en el parque este jueves')).toBe('el parque');
        expect(parseMeetingPoint('Parque del Perro', 'salimos 7:00 desde el Parque del Perro')).toBe('Parque del Perro');
    });
});

describe('resolveDay', () => {
    it('counts today and tomorrow from the phone calendar', () => {
        expect(resolveDay({ relative_day: 'today' }, NOW, 'Salida hoy a las 2')).toEqual({ year: 2026, month: 11, day: 21 });
        expect(resolveDay({ relative_day: 'tomorrow' }, NOW, 'Caminata mañana a las 5')).toEqual({ year: 2026, month: 11, day: 22 });
        expect(resolveDay({ relative_day: 'day_after_tomorrow' }, NOW, 'Aves pasado mañana')).toEqual({ year: 2026, month: 11, day: 23 });
    });

    it('takes the next occurrence of a named weekday, today included', () => {
        expect(resolveDay({ weekday: 'sunday' }, NOW, 'este domingo')).toEqual({ year: 2026, month: 11, day: 22 });
        expect(resolveDay({ weekday: 'saturday' }, NOW, 'el sábado')).toEqual({ year: 2026, month: 11, day: 21 });
        expect(resolveDay({ weekday: 'friday' }, NOW, 'el viernes')).toEqual({ year: 2026, month: 11, day: 27 });
    });

    it('keeps an explicit date when its weekday agrees', () => {
        expect(resolveDay({ date: '2026-12-13', weekday: 'sunday' }, NOW, 'el domingo 13 de diciembre')).toEqual({ year: 2026, month: 12, day: 13 });
    });

    it('trusts the named weekday over a date the model miscounted', () => {
        expect(resolveDay({ date: '2026-11-23', weekday: 'sunday' }, NOW, 'este domingo')).toEqual({ year: 2026, month: 11, day: 22 });
    });

    it('moves a month already past to next year', () => {
        expect(resolveDay({ date: '2026-01-03' }, NOW, 'el 3 de enero')).toEqual({ year: 2027, month: 1, day: 3 });
    });

    it('drops impossible dates and leaves the day empty when nothing is said', () => {
        expect(resolveDay({ date: '2026-02-31' }, NOW, 'el 31 de febrero')).toBeNull();
        expect(resolveDay({ date: 'el domingo' }, NOW, 'Paseo al río')).toBeNull();
        expect(resolveDay({}, NOW, 'Paseo al río Pance')).toBeNull();
    });

    it('ignores a day the sentence never gave (seen with the phone model)', () => {
        expect(resolveDay({ relative_day: 'today' }, NOW, 'Paseo al río Pance')).toBeNull();
        expect(resolveDay({ weekday: 'saturday' }, NOW, 'Paseo al río Pance')).toBeNull();
        expect(resolveDay({ date: '2026-11-28' }, NOW, 'Paseo al río Pance')).toBeNull();
    });

    it('falls back to the named weekday when the relative day is not in the sentence', () => {
        expect(resolveDay({ relative_day: 'today', weekday: 'saturday' }, NOW, 'Rodada a Dapa el sábado')).toEqual({ year: 2026, month: 11, day: 21 });
        expect(resolveDay({ relative_day: 'today', weekday: 'friday' }, NOW, 'Travesía el viernes, salida 4 am')).toEqual({ year: 2026, month: 11, day: 27 });
    });

    it('reads the day from the sentence when the model misses it (seen with the phone model)', () => {
        expect(resolveDay({ date: '2026-11-28' }, NOW, 'Rodada a Dapa el sábado')).toEqual({ year: 2026, month: 11, day: 21 });
        expect(resolveDay({}, NOW, 'Yoga en el parque este jueves')).toEqual({ year: 2026, month: 11, day: 26 });
        expect(resolveDay({ relative_day: 'tomorrow' }, NOW, 'Aves en el Km 18 pasado mañana')).toEqual({ year: 2026, month: 11, day: 23 });
    });

    it('does not read "de la mañana" as tomorrow', () => {
        expect(resolveDay({ relative_day: 'tomorrow', weekday: 'wednesday' }, NOW, 'Trote el miércoles a las 6 de la mañana')).toEqual({ year: 2026, month: 11, day: 25 });
        expect(resolveDay({ relative_day: 'tomorrow' }, NOW, 'Trote a las 6 de la mañana')).toBeNull();
    });
});

describe('normalizeDraft', () => {
    it('drops a spot limit the sentence never mentions', () => {
        const draft = normalizeDraft({ title: 'Paseo', capacity: 15 }, 'Paseo al río Pance', NOW);
        expect(draft.capacity).toBeNull();
    });

    it('keeps a spot limit backed by the sentence', () => {
        expect(normalizeDraft({ capacity: '12' }, 'de 12 personas máximo', NOW).capacity).toBe(12);
        expect(normalizeDraft({ capacity: 15 }, 'máximo quince cupos', NOW).capacity).toBe(15);
    });

    it('drops a difficulty the sentence does not state', () => {
        expect(normalizeDraft({ difficulty: 'moderate' }, 'Paseo al río Pance', NOW).difficulty).toBeNull();
        expect(normalizeDraft({ difficulty: 'extreme' }, 'nivel extremo', NOW).difficulty).toBeNull();
        expect(normalizeDraft({ difficulty: 'hard' }, 'ascenso exigente', NOW).difficulty).toBe('hard');
    });

    it('treats placeholder strings as empty', () => {
        const draft = normalizeDraft({ title: '  ', meeting_point: 'null', equipment: 'ninguno' }, 'x', NOW);
        expect(draft.title).toBeNull();
        expect(draft.meetingPoint).toBeNull();
        expect(draft.equipment).toBeNull();
    });

    it('marks a return past midnight and ignores a return with no departure', () => {
        expect(normalizeDraft({ start_time: '20:00', end_time: '02:00' }, 'salimos a las 8 pm y volvemos a las 2', NOW)).toMatchObject({
            startTime: { hour: 20, minute: 0 },
            endTime: { hour: 2, minute: 0 },
            endDayOffset: 1,
        });
        expect(normalizeDraft({ end_time: '18:00' }, 'x', NOW).endTime).toBeNull();
    });

    it('lists only the fields it filled', () => {
        const draft = normalizeDraft({ title: 'Salida', start_time: '06:00' }, 'Salida a las 6', NOW);
        expect(filledFields(draft)).toEqual(['title', 'startTime']);
    });
});

describe('draftEventFromPhrase', () => {
    it('asks phone first, with today in the instructions, and says who answered', async () => {
        native.generate.mockResolvedValue({
            text: '```json\n{"title":"Salida al Pance","weekday":"sunday","start_time":"06:30","capacity":15}\n```',
            source: 'on_device',
            ms: 310,
        });

        const result = await draftEventFromPhrase('Salida al Pance el domingo 6:30 am, 15 cupos', { now: NOW });

        const request = native.generate.mock.calls[0][0];
        expect(request.mode).toBe('prefer_on_device');
        expect(request.prompt).toContain('Today is saturday 2026-11-21');
        expect(request.prompt).toContain('Salida al Pance el domingo 6:30 am, 15 cupos');
        expect(result.source).toBe('on_device');
        expect(result.draft).toMatchObject({
            title: 'Salida al Pance',
            day: { year: 2026, month: 11, day: 22 },
            startTime: { hour: 6, minute: 30 },
            endTime: null,
            capacity: 15,
            difficulty: null,
        });
    });

    it('fails with a typed error when the answer is not JSON', async () => {
        native.generate.mockResolvedValue({ text: 'No entendí', source: 'cloud', ms: 10 });
        await expect(draftEventFromPhrase('hola', { now: NOW })).rejects.toMatchObject({ code: 'invalid_format' });
    });

    it('never puts the sentence in the error', async () => {
        native.generate.mockRejectedValue(Object.assign(new Error('native'), { code: 'ERR_NETWORK' }));
        const error = await draftEventFromPhrase('Salida secreta al Pance', { now: NOW }).catch((e: Error) => e);
        expect(error).toMatchObject({ code: 'network' });
        expect(String((error as Error).message)).not.toContain('Pance');
    });

    it('keeps the instructions in English for the phone model', () => {
        expect(buildEventDraftSystem(NOW)).toMatch(/^You extract/);
    });
});

describe('the sample sentences', () => {
    const WEEKDAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const RELATIVE = ['today', 'tomorrow', 'day_after_tomorrow'];

    /** What a model that reads the sentence perfectly would answer. */
    function idealAnswer(sample: EventDraftSample): RawEventDraft {
        const e = sample.expect;
        const day = e.day;
        return {
            title: e.titleIncludes ? `Salida ${e.titleIncludes}` : null,
            difficulty: e.difficulty ?? null,
            weekday: day && 'weekday' in day ? WEEKDAY_NAMES[day.weekday] : null,
            relative_day: day && 'offsetDays' in day ? RELATIVE[day.offsetDays] : null,
            date: day && 'month' in day ? `2026-${String(day.month).padStart(2, '0')}-${String(day.day).padStart(2, '0')}` : null,
            start_time: e.startTime ?? null,
            end_time: e.endTime ?? null,
            meeting_point: e.meetingPointIncludes ?? null,
            capacity: e.capacity ?? null,
            equipment: e.equipmentIncludes ?? null,
        };
    }

    it('are 30 in Spanish and 10 in English', () => {
        expect(EVENT_DRAFT_SAMPLES.filter((s) => s.lang === 'es')).toHaveLength(30);
        expect(EVENT_DRAFT_SAMPLES.filter((s) => s.lang === 'en')).toHaveLength(10);
    });

    it.each(EVENT_DRAFT_SAMPLES.map((sample) => [sample.phrase, sample]))('a perfect reading of "%s" passes every check', (_, sample) => {
        const draft = normalizeDraft(idealAnswer(sample), sample.phrase, NOW);
        expect(checkSample(sample, draft, NOW).filter((check) => !check.ok)).toEqual([]);
    });

    it('flags a field the model invented', () => {
        const sample = EVENT_DRAFT_SAMPLES.find((s) => s.phrase === 'Paseo al río Pance')!;
        // normalizeDraft would drop this time (no hour in the sentence); the checker sees it as the model wrote it.
        const draft = { ...normalizeDraft({ title: 'Paseo al río Pance' }, sample.phrase, NOW), startTime: { hour: 7, minute: 0 } };
        expect(checkSample(sample, draft, NOW).filter((check) => !check.ok)).toEqual([{ field: 'startTime', ok: false, failure: 'invented' }]);
    });

    it('tells a missed field from a wrong one', () => {
        const sample = EVENT_DRAFT_SAMPLES.find((s) => s.phrase.startsWith('Rodada en bici a Dapa'))!;
        const draft = { ...normalizeDraft({ title: 'Rodada a Dapa', capacity: 20 }, sample.phrase, NOW), startTime: { hour: 8, minute: 0 } };
        const failures = checkSample(sample, draft, NOW).filter((check) => !check.ok);
        expect(failures).toEqual([
            { field: 'startTime', ok: false, failure: 'wrong' },
            { field: 'meetingPoint', ok: false, failure: 'missed' },
        ]);
    });

    it('totals readings per field and kind of failure', () => {
        const sample = EVENT_DRAFT_SAMPLES.find((s) => s.phrase === 'Paseo al río Pance')!;
        const good = checkSample(sample, normalizeDraft({ title: 'Paseo al río Pance' }, sample.phrase, NOW), NOW);
        const invented = checkSample(sample, { ...normalizeDraft({ title: 'Paseo al río Pance' }, sample.phrase, NOW), startTime: { hour: 7, minute: 0 } }, NOW);
        const report = tallyReadings([good, invented, null]);
        expect(report).toMatchObject({ readings: 3, perfect: 1, errors: 1 });
        expect(report.fields.startTime).toEqual({ ok: 1, missed: 0, invented: 1, wrong: 0 });
        expect(report.fields.title).toEqual({ ok: 2, missed: 0, invented: 0, wrong: 0 });
    });
});

describe('values the sentence never gave', () => {
    it('keeps a time only when the sentence writes its hour, noon or midnight', () => {
        expect(timeInPhrase({ hour: 6, minute: 30 }, 'salimos 6:30 am')).toEqual({ hour: 6, minute: 30 });
        expect(timeInPhrase({ hour: 18, minute: 0 }, 'a las 6 de la tarde')).toEqual({ hour: 18, minute: 0 });
        expect(timeInPhrase({ hour: 18, minute: 30 }, 'salida 18h30')).toEqual({ hour: 18, minute: 30 });
        expect(timeInPhrase({ hour: 12, minute: 0 }, 'almuerzo al mediodía')).toEqual({ hour: 12, minute: 0 });
        expect(timeInPhrase({ hour: 7, minute: 0 }, 'Yoga en el parque este jueves, 25 cupos')).toBeNull();
        expect(timeInPhrase({ hour: 5, minute: 0 }, 'cupo para 15')).toBeNull();
    });

    it('keeps only the gear the sentence mentions', () => {
        expect(equipmentInPhrase('agua, bloqueador solar', 'traer agua y bloqueador')).toBe('agua, bloqueador solar');
        expect(equipmentInPhrase('agua y gorra', 'lleva agua')).toBe('agua');
        expect(equipmentInPhrase('tu mat', 'trae tu mat')).toBe('tu mat');
        expect(equipmentInPhrase('linterna frontal', 'Ciclopaseo nocturno el viernes, cupo para 30')).toBeNull();
        expect(equipmentInPhrase('binoculars', 'Bring binoculars and water')).toBe('binoculars');
        expect(equipmentInPhrase('bici', 'Rodada en bici a Dapa el sábado, cupo para 20')).toBeNull();
        expect(equipmentInPhrase('bici, casco', 'Paseo en bici el lunes, llevar casco')).toBe('casco');
    });

    it('treats a place named after "al <noun>" as a destination', () => {
        expect(parseMeetingPoint('Pance', 'Paseo al río Pance')).toBeNull();
        expect(parseMeetingPoint('Parque del Perro', 'Rodada el sábado, salimos 7:00 desde el Parque del Perro')).toBe('Parque del Perro');
    });

    it('drops a meeting point the sentence never names', () => {
        expect(parseMeetingPoint('Parque principal', 'Senderismo nivel medio hoy a las 3 de la tarde')).toBeNull();
        expect(parseMeetingPoint('la bomba de Pance', 'nos vemos en la bomba de Pance')).toBe('la bomba de Pance');
    });

    it('does not read a distance as a capacity', () => {
        expect(normalizeDraft({ capacity: 60 }, 'Rodada de 60 km el jueves, salida 5:15 am', NOW).capacity).toBeNull();
        expect(normalizeDraft({ capacity: 15 }, 'Salida el sábado, 15 cupos', NOW).capacity).toBe(15);
    });

    it('does not take the activity, the title or a day for the meeting point', () => {
        expect(parseMeetingPoint('Rodada de 60 km', 'Rodada de 60 km el jueves, salida 5:15 am')).toBeNull();
        expect(parseMeetingPoint('Photography walk', 'A walk today at 4 pm', 'Photography walk')).toBeNull();
        expect(parseMeetingPoint('hoy', 'Senderismo nivel medio hoy a las 3 de la tarde')).toBeNull();
        expect(parseMeetingPoint('Parque del Perro', 'Yoga mañana en el Parque del Perro', 'Yoga en el parque')).toBe('Parque del Perro');
    });
});
