/**
 * FARA-72 — the web build of the AI module, with the Firebase JS SDK and
 * Chrome's Prompt API faked. Checks it keeps the native modules' contract:
 * who answered, typed error codes, and the debug App Check token.
 */

const mockGenerateContent = jest.fn();
const mockInitializeDeviceModel = jest.fn();
const mockGetGenerativeModel = jest.fn(() => ({ generateContent: mockGenerateContent, initializeDeviceModel: mockInitializeDeviceModel }));
const mockInitializeAppCheck = jest.fn();

class MockAIError extends Error {
    constructor(public code: string, message: string) {
        super(message);
    }
}

jest.mock('firebase/app', () => ({ getApps: () => [], getApp: jest.fn(), initializeApp: jest.fn(() => ({ name: 'app' })) }));
jest.mock('firebase/app-check', () => ({ initializeAppCheck: mockInitializeAppCheck, ReCaptchaEnterpriseProvider: jest.fn() }));
jest.mock('firebase/ai', () => ({
    AIError: MockAIError,
    getAI: jest.fn(() => ({})),
    getGenerativeModel: mockGetGenerativeModel,
    GoogleAIBackend: jest.fn(),
    InferenceSource: { ON_DEVICE: 'on_device', IN_CLOUD: 'in_cloud' },
}));

// The React Native test environment has no localStorage; the browser does.
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
        clear: () => store.clear(),
    },
});

const OPTIONS = { cloudModel: 'gemini-test', onDeviceModel: 'stable' as const };

function load(env: Record<string, string | undefined> = {}) {
    jest.resetModules();
    Object.assign(process.env, {
        EXPO_PUBLIC_FIREBASE_API_KEY: 'key',
        EXPO_PUBLIC_FIREBASE_WEB_APP_ID: '1:1:web:1',
        EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'farallones1',
        EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY: '',
        ...env,
    });
    return require('../index.web') as typeof import('../index.web');
}

beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    delete (globalThis as { LanguageModel?: unknown }).LanguageModel;
    delete (globalThis as { FIREBASE_APPCHECK_DEBUG_TOKEN?: unknown }).FIREBASE_APPCHECK_DEBUG_TOKEN;
});

it('is null without the web app config, so screens hide the AI', () => {
    expect(load({ EXPO_PUBLIC_FIREBASE_API_KEY: '' }).FarallonesAi).toBeNull();
});

it('reports the on-device answer as on_device and passes mode and cloud model through', async () => {
    mockGenerateContent.mockResolvedValue({ response: { text: () => '{"a":1}', inferenceSource: 'on_device' } });
    const ai = load().FarallonesAi!;

    const result = await ai.generate({ ...OPTIONS, mode: 'prefer_on_device', prompt: 'hola' });

    expect(result).toMatchObject({ text: '{"a":1}', source: 'on_device' });
    expect(mockGetGenerativeModel).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ mode: 'prefer_on_device', inCloudParams: { model: 'gemini-test' } }),
    );
});

it('holds both models to the schema when one is given', async () => {
    mockGenerateContent.mockResolvedValue({ response: { text: () => '{}', inferenceSource: 'on_device' } });
    const schema = { type: 'object', properties: { title: { type: 'string' } } };
    await load().FarallonesAi!.generate({ ...OPTIONS, mode: 'prefer_on_device', prompt: 'hola', responseSchema: schema });

    const params = (mockGetGenerativeModel.mock.calls[0] as unknown[])[1] as {
        inCloudParams: { generationConfig: unknown };
        onDeviceParams: { promptOptions: unknown; createOptions: { topK: number } };
    };
    expect(params.inCloudParams.generationConfig).toEqual({ responseMimeType: 'application/json', responseJsonSchema: schema });
    expect(params.onDeviceParams.promptOptions).toEqual({ responseConstraint: schema });
    expect(params.onDeviceParams.createOptions.topK).toBe(1);
});

it('reports a cloud answer as cloud', async () => {
    mockGenerateContent.mockResolvedValue({ response: { text: () => 'ok', inferenceSource: 'in_cloud' } });
    const result = await load().FarallonesAi!.generate({ ...OPTIONS, mode: 'only_in_cloud', prompt: 'hola' });
    expect(result.source).toBe('cloud');
});

it('fails only_on_device with the native code when Chrome has no Prompt API', async () => {
    await expect(load().FarallonesAi!.generate({ ...OPTIONS, mode: 'only_on_device', prompt: 'hola' })).rejects.toMatchObject({
        code: 'ERR_ON_DEVICE_UNAVAILABLE',
    });
    expect(mockGenerateContent).not.toHaveBeenCalled();
});

it.each([
    ['fetch-error', 'Failed to fetch', 'ERR_NETWORK'],
    ['error', 'Firebase App Check token is invalid', 'ERR_APP_CHECK'],
    ['response-error', 'firebasevertexai.googleapis.com has not been used in project', 'ERR_SERVICE_DISABLED'],
    ['fetch-error', 'Error fetching from https://firebasevertexai.googleapis.com/v1beta/...: [429 ] Resource exhausted', 'ERR_BUSY'],
    ['fetch-error', 'Error fetching from https://firebasevertexai.googleapis.com/v1beta/...: [500 ] This model is currently experiencing high demand.', 'ERR_BUSY'],
])('maps SDK error %s to %s', async (code, message, expected) => {
    mockGenerateContent.mockRejectedValue(new MockAIError(code, message));
    const error = await load().FarallonesAi!.generate({ ...OPTIONS, mode: 'prefer_on_device', prompt: 'Salida secreta' }).catch((e) => e);
    expect(error.code).toBe(expected);
    expect(error.message).not.toContain('Salida secreta');
});

it('uses Chrome availability for the on-device model', async () => {
    (globalThis as { LanguageModel?: unknown }).LanguageModel = { availability: jest.fn().mockResolvedValue('downloadable') };
    expect(await load().FarallonesAi!.getAvailability(OPTIONS)).toBe('downloadable');
});

it('says unavailable when the browser has no Prompt API', async () => {
    expect(await load().FarallonesAi!.getAvailability(OPTIONS)).toBe('unavailable');
});

it('reports download progress as a fraction', async () => {
    (globalThis as { LanguageModel?: unknown }).LanguageModel = { availability: jest.fn() };
    mockInitializeDeviceModel.mockImplementation(async (onProgress: (v: number) => void) => onProgress(0.5));
    const ai = load().FarallonesAi!;
    const seen: (number | undefined)[] = [];
    ai.addListener('onDownloadProgress', (p) => seen.push(p.fraction));

    await ai.prepare(OPTIONS);

    expect(seen).toEqual([0, 0.5, 1]);
});

it('uses a stable debug App Check token when there is no reCAPTCHA key', async () => {
    const ai = load().FarallonesAi!;
    const token = await ai.getAppCheckDebugToken();

    expect(token).toMatch(/[0-9a-f-]{36}/);
    expect((globalThis as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string }).FIREBASE_APPCHECK_DEBUG_TOKEN).toBe(token);
    expect(await ai.getAppCheckDebugToken()).toBe(token);
    expect(ai.getConfig()).toEqual({ appCheckProvider: 'debug', platform: 'web' });
});

describe('with a reCAPTCHA site key', () => {
    const dev = (globalThis as { __DEV__?: boolean }).__DEV__;
    afterEach(() => {
        (globalThis as { __DEV__?: boolean }).__DEV__ = dev;
    });

    it('uses reCAPTCHA Enterprise and no debug token in the published build', async () => {
        (globalThis as { __DEV__?: boolean }).__DEV__ = false;
        const ai = load({ EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY: 'site-key' }).FarallonesAi!;
        expect(await ai.getAppCheckDebugToken()).toBeNull();
        expect(ai.getConfig().appCheckProvider).toBe('recaptcha_enterprise');
    });

    it('keeps the debug token in development, where the key (bound to the public domain) cannot work', async () => {
        (globalThis as { __DEV__?: boolean }).__DEV__ = true;
        const ai = load({ EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY: 'site-key' }).FarallonesAi!;
        expect(await ai.getAppCheckDebugToken()).toMatch(/[0-9a-f-]{36}/);
        expect(ai.getConfig().appCheckProvider).toBe('debug');
    });
});
