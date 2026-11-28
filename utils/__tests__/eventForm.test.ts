import {
    composeIso,
    copyFromEvent,
    defaultEnd,
    firstInvalidStep,
    splitIso,
    validateStep,
    type CopySource,
    type StepValues,
} from '../eventForm';

const local = (h: number, m = 0, day = 10) => new Date(2027, 11, day, h, m).toISOString();

const source: CopySource = {
    title: 'Amanecer en Pico de Loro',
    description: 'Salida corta',
    mode: 'hybrid',
    location: { name: 'Pance', address: 'Km 3', lat: 1, lng: 2 },
    visibility: 'public_open',
    starts_at: local(5, 30),
    ends_at: local(14, 0),
    registration_policy: 'requires_approval',
    capacity: 20,
    allow_waitlist: true,
    requires_transport: true,
};

describe('copyFromEvent', () => {
    it('copies the settings and keeps the times of day, leaving the date empty', () => {
        const copy = copyFromEvent(source);
        expect(copy).toMatchObject({
            title: 'Amanecer en Pico de Loro', description: 'Salida corta', mode: 'hybrid',
            locationName: 'Pance', locationAddress: 'Km 3', visibility: 'public_open',
            registrationPolicy: 'requires_approval', capacityEnabled: true, capacity: '20',
            allowWaitlist: true, requiresTransport: true,
            day: null, startTime: { hour: 5, minute: 30 }, endTime: { hour: 14, minute: 0 }, endDayOffset: 0,
        });
    });

    it('falls back to defaults when the list omits the extra settings', () => {
        const copy = copyFromEvent({ ...source, registration_policy: undefined, capacity: undefined, description: null });
        expect(copy.registrationPolicy).toBe('auto');
        expect(copy.capacityEnabled).toBe(false);
        expect(copy.capacity).toBe('');
        expect(copy.description).toBe('');
    });

    it('copies difficulty and what to bring (FARA-75), empty when the source has none', () => {
        expect(copyFromEvent({ ...source, difficulty: 'hard', equipment: 'Linterna' })).toMatchObject({ difficulty: 'hard', equipment: 'Linterna' });
        expect(copyFromEvent(source)).toMatchObject({ difficulty: null, equipment: '' });
    });

    it('keeps an overnight end as a day offset', () => {
        const copy = copyFromEvent({ ...source, ends_at: local(2, 0, 11) });
        expect(copy.endDayOffset).toBe(1);
    });

    it('has no times when the source has none', () => {
        const copy = copyFromEvent({ ...source, starts_at: '', ends_at: null });
        expect(copy.startTime).toBeNull();
        expect(copy.endTime).toBeNull();
    });
});

describe('time helpers', () => {
    it('round-trips an instant', () => {
        const iso = local(9, 15);
        const parts = splitIso(iso)!;
        expect(composeIso(parts.day, parts.time)).toBe(iso);
    });

    it('is empty until both day and time exist', () => {
        expect(composeIso(null, { hour: 1, minute: 0 })).toBe('');
        expect(composeIso({ year: 2027, month: 1, day: 1 }, null)).toBe('');
    });

    it('suggests four hours later, rolling past midnight', () => {
        expect(defaultEnd({ hour: 5, minute: 30 })).toEqual({ time: { hour: 9, minute: 30 }, offsetDays: 0 });
        expect(defaultEnd({ hour: 22, minute: 0 })).toEqual({ time: { hour: 2, minute: 0 }, offsetDays: 1 });
    });
});

describe('validateStep', () => {
    const valid: StepValues = {
        title: 'Hike', day: { year: 2027, month: 12, day: 10 },
        startTime: { hour: 5, minute: 0 }, endTime: { hour: 9, minute: 0 }, endDayOffset: 0,
        mode: 'in_person', virtualUrl: '', capacityEnabled: false, capacity: '',
    };

    it('passes a complete form', () => {
        for (const step of [1, 2, 3] as const) expect(validateStep(step, valid)).toEqual({});
        expect(firstInvalidStep(valid)).toBeNull();
    });

    it('step 1 checks title, dates and the virtual link only', () => {
        const errors = validateStep(1, { ...valid, title: ' a', day: null, mode: 'virtual', capacityEnabled: true });
        expect(Object.keys(errors).sort()).toEqual(['ends_at', 'starts_at', 'title', 'virtual_url']);
    });

    it('requires the end to be after the start', () => {
        expect(validateStep(1, { ...valid, endTime: { hour: 4, minute: 0 } }).ends_at).toBe('eventForm.vEndAfter');
        expect(validateStep(1, { ...valid, endTime: { hour: 4, minute: 0 }, endDayOffset: 1 })).toEqual({});
    });

    it('step 2 checks capacity only', () => {
        expect(validateStep(2, { ...valid, title: '', capacityEnabled: true, capacity: '0' })).toEqual({ capacity: 'eventForm.vCapacity' });
        expect(validateStep(2, { ...valid, capacityEnabled: true, capacity: '2.5' }).capacity).toBeDefined();
        expect(validateStep(2, { ...valid, capacityEnabled: true, capacity: '12' })).toEqual({});
    });

    it('finds the first step with a problem', () => {
        expect(firstInvalidStep({ ...valid, capacityEnabled: true, capacity: '' })).toBe(2);
        expect(firstInvalidStep({ ...valid, title: '', capacityEnabled: true })).toBe(1);
    });
});
