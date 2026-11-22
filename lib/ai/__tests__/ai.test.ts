import { z } from 'zod';
import { AiError, buildPrompt, extractJson, generate, getAvailability, prepare } from '..';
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

const nativeError = (code: string) => Object.assign(new Error('native'), { code });

beforeEach(() => jest.clearAllMocks());

describe('generate', () => {
    it('sends the schema as plain JSON Schema so the models are held to it', async () => {
        native.generate.mockResolvedValue({ text: '{"title":"x"}', source: 'cloud', ms: 1 });
        await generate({ prompt: 'x', mode: 'prefer_on_device', schema: z.object({ title: z.string() }) });
        const { responseSchema } = native.generate.mock.calls[0][0];
        expect(responseSchema).toMatchObject({ type: 'object', properties: { title: { type: 'string' } } });
        expect(responseSchema).not.toHaveProperty('$schema');
    });

    it('sends no schema for free text', async () => {
        native.generate.mockResolvedValue({ text: 'ok', source: 'cloud', ms: 1 });
        await generate({ prompt: 'x', mode: 'prefer_on_device' });
        expect(native.generate.mock.calls[0][0]).not.toHaveProperty('responseSchema');
    });

    it('passes the mode through and reports who answered', async () => {
        native.generate.mockResolvedValue({ text: 'Hola', source: 'cloud', ms: 420 });

        const result = await generate({ prompt: 'Saluda', mode: 'prefer_on_device' });

        expect(native.generate).toHaveBeenCalledWith(
            expect.objectContaining({ mode: 'prefer_on_device', prompt: 'Saluda', cloudModel: expect.any(String), onDeviceModel: 'stable' }),
        );
        expect(result).toEqual({ text: 'Hola', json: null, source: 'cloud', ms: 420 });
    });

    it.each(['only_on_device', 'prefer_on_device', 'prefer_in_cloud', 'only_in_cloud'] as const)('sends mode %s unchanged', async (mode) => {
        native.generate.mockResolvedValue({ text: 'ok', source: 'on_device', ms: 1 });
        await generate({ prompt: 'x', mode });
        expect(native.generate.mock.calls[0][0].mode).toBe(mode);
    });

    it('puts the system instructions ahead of the prompt', () => {
        expect(buildPrompt('¿Qué llevo?', 'Eres guía de montaña.')).toBe('Eres guía de montaña.\n\n¿Qué llevo?');
    });

    it('parses and validates JSON against the schema', async () => {
        const schema = z.object({ title: z.string(), seats: z.number() });
        native.generate.mockResolvedValue({ text: '```json\n{"title":"Cerro","seats":12}\n```', source: 'on_device', ms: 900 });

        const result = await generate({ prompt: 'Salida al cerro para 12', mode: 'only_on_device', schema });

        expect(result.json).toEqual({ title: 'Cerro', seats: 12 });
        expect(native.generate.mock.calls[0][0].prompt).toContain('JSON Schema');
    });

    it('rejects JSON that does not match the schema', async () => {
        const schema = z.object({ seats: z.number() });
        native.generate.mockResolvedValue({ text: '{"seats":"doce"}', source: 'cloud', ms: 1 });

        await expect(generate({ prompt: 'x', mode: 'only_in_cloud', schema })).rejects.toMatchObject({ code: 'invalid_format' });
    });

    it('rejects an answer with no JSON at all', () => {
        expect(() => extractJson('No puedo ayudarte con eso.')).toThrow(AiError);
    });

    it.each([
        ['ERR_ON_DEVICE_UNAVAILABLE', 'on_device_unavailable'],
        ['ERR_NETWORK', 'network'],
        ['ERR_APP_CHECK', 'app_check'],
        ['ERR_SERVICE_DISABLED', 'service_disabled'],
        ['ERR_BUSY', 'busy'],
        ['ERR_SOMETHING_NEW', 'unknown'],
    ])('maps native %s to a typed %s error', async (nativeCode, code) => {
        native.generate.mockRejectedValue(nativeError(nativeCode));

        await expect(generate({ prompt: 'x', mode: 'only_on_device' })).rejects.toMatchObject({ name: 'AiError', code });
    });

    it('never puts the prompt or the answer in the error', async () => {
        native.generate.mockResolvedValue({ text: 'alergia a la penicilina', source: 'on_device', ms: 1 });

        const error = await generate({ prompt: 'datos médicos de Ana', mode: 'only_on_device', schema: z.object({ a: z.string() }) }).catch(
            (e: AiError) => e,
        );

        expect(error).toBeInstanceOf(AiError);
        expect(String((error as AiError).message)).not.toMatch(/penicilina|Ana/);
    });

    it('refuses an empty prompt without calling the model', async () => {
        await expect(generate({ prompt: '   ', mode: 'prefer_on_device' })).rejects.toMatchObject({ code: 'invalid_request' });
        expect(native.generate).not.toHaveBeenCalled();
    });
});

describe('availability and download', () => {
    it('reports what the native module says', async () => {
        native.getAvailability.mockResolvedValue('downloadable');
        await expect(getAvailability()).resolves.toBe('downloadable');
    });

    it('treats a failing check as unavailable', async () => {
        native.getAvailability.mockRejectedValue(new Error('boom'));
        await expect(getAvailability()).resolves.toBe('unavailable');
    });

    it('forwards download progress and stops listening when done', async () => {
        const remove = jest.fn();
        native.addListener.mockReturnValue({ remove });
        native.prepare.mockResolvedValue(true);
        const onProgress = jest.fn();

        await prepare(onProgress);

        expect(native.addListener).toHaveBeenCalledWith('onDownloadProgress', onProgress);
        expect(remove).toHaveBeenCalled();
    });

    it('stops listening and types the error when the download fails', async () => {
        const remove = jest.fn();
        native.addListener.mockReturnValue({ remove });
        native.prepare.mockRejectedValue(nativeError('ERR_ON_DEVICE_UNAVAILABLE'));

        await expect(prepare(jest.fn())).rejects.toMatchObject({ code: 'on_device_unavailable' });
        expect(remove).toHaveBeenCalled();
    });
});
