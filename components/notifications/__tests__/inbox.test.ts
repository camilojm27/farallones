import { initI18n } from '../../../i18n';
import { inboxSections, notificationIcon, notificationWhen } from '../inbox';
import type { AppNotification } from '../../../types';

// jest.mock calls are hoisted above the imports.
jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: { getItem: jest.fn(async () => null), setItem: jest.fn(), removeItem: jest.fn() },
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es' }] }));


const n = (id: string, created_at: string): AppNotification => ({
    id, type: 'event.changed', version: 1, resource: null, title: 't', body: 'b', read_at: null, created_at,
});

// A Saturday afternoon, local time.
const NOW = new Date(2026, 10, 14, 15, 0);
const local = (day: number, hour = 10, minute = 0) => new Date(2026, 10, day, hour, minute).toISOString();

beforeAll(async () => {
    await initI18n();
});

it('groups the inbox into today, this week and earlier, keeping the order', () => {
    const sections = inboxSections(
        [n('a', local(14, 9)), n('b', local(13)), n('c', local(8)), n('d', local(7)), n('e', local(1))],
        NOW,
    );
    expect(sections.map((s) => [s.key, s.data.map((x) => x.id)])).toEqual([
        ['today', ['a']],
        ['week', ['b', 'c']],
        ['earlier', ['d', 'e']],
    ]);
});

it('drops empty groups', () => {
    expect(inboxSections([n('a', local(1))], NOW).map((s) => s.key)).toEqual(['earlier']);
    expect(inboxSections([], NOW)).toEqual([]);
});

it('says when in words', () => {
    expect(notificationWhen(NOW.toISOString(), NOW)).toBe('Hace un momento');
    expect(notificationWhen(local(14, 14, 55), NOW)).toBe('Hace 5 minutos');
    expect(notificationWhen(local(14, 13, 0), NOW)).toBe('Hace 2 horas');
    expect(notificationWhen(local(13, 16, 30), NOW)).toMatch(/^Ayer a las /);
    expect(notificationWhen(local(3), NOW)).toBe('3 de noviembre');
});

it('picks a mark by the kind of notice', () => {
    expect(notificationIcon('transport.seat_approved')).toBe('car-outline');
    expect(notificationIcon('join_request.reviewed')).toBe('people-outline');
    expect(notificationIcon('event.reminder_due')).toBe('time-outline');
    expect(notificationIcon('event.cancelled')).toBe('calendar-outline');
});
