/**
 * FARA-77 — the native bridge on iOS: the schema reaches Swift with its
 * property order, which the dictionary bridge would otherwise lose.
 */
import { Platform } from 'react-native';

const mockGenerate = jest.fn();
const mockNative = { generate: mockGenerate, getConfig: jest.fn(() => ({ appCheckProvider: 'debug', platform: 'ios' })) };

jest.mock('expo-modules-core', () => ({ requireOptionalNativeModule: jest.fn(() => mockNative) }));

function load(os: typeof Platform.OS) {
    jest.resetModules();
    jest.doMock('react-native', () => ({ Platform: { OS: os } }));
    return require('../index') as typeof import('../index');
}

const SCHEMA = {
    type: 'object',
    properties: {
        title: { anyOf: [{ type: 'string' }, { type: 'null' }] },
        start: { type: 'object', properties: { hour: { type: 'number' }, minute: { type: 'number' } } },
        tags: { type: 'array', items: { type: 'object', properties: { b: { type: 'string' }, a: { type: 'string' } } } },
    },
};

beforeEach(() => jest.clearAllMocks());

it('adds x-order to every object, nested and in arrays, keeping the written order', () => {
    const ordered = load('ios').withPropertyOrder(SCHEMA) as typeof SCHEMA & { 'x-order': string[] };
    expect(ordered['x-order']).toEqual(['title', 'start', 'tags']);
    expect((ordered.properties.start as unknown as { 'x-order': string[] })['x-order']).toEqual(['hour', 'minute']);
    expect((ordered.properties.tags.items as unknown as { 'x-order': string[] })['x-order']).toEqual(['b', 'a']);
    expect((ordered.properties.title as Record<string, unknown>)['x-order']).toBeUndefined();
});

it('sends the ordered schema to Swift on iOS and leaves other calls alone', async () => {
    mockGenerate.mockResolvedValue({ text: '{}', source: 'on_device', ms: 1 });
    const { FarallonesAi } = load('ios');

    await FarallonesAi!.generate({ prompt: 'hola', mode: 'prefer_on_device', cloudModel: 'm', onDeviceModel: 'stable', responseSchema: SCHEMA });

    expect(mockGenerate.mock.calls[0][0].responseSchema['x-order']).toEqual(['title', 'start', 'tags']);
    expect(FarallonesAi!.getConfig()).toEqual({ appCheckProvider: 'debug', platform: 'ios' });
});

it('passes the request through untouched on Android', async () => {
    mockGenerate.mockResolvedValue({ text: '{}', source: 'cloud', ms: 1 });
    const { FarallonesAi } = load('android');

    await FarallonesAi!.generate({ prompt: 'hola', mode: 'only_in_cloud', cloudModel: 'm', onDeviceModel: 'stable', responseSchema: SCHEMA });

    expect(mockGenerate.mock.calls[0][0].responseSchema).toBe(SCHEMA);
});
