import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { AIError, getAI, getGenerativeModel, GoogleAIBackend, InferenceSource, type AI, type HybridParams } from 'firebase/ai';
import type {
    FarallonesAiNativeModule,
    NativeAvailability,
    NativeConfig,
    NativeDownloadProgress,
    NativeGenerateRequest,
    NativeGenerateResult,
    NativeModelOptions,
} from './types';

export * from './types';

/**
 * FARA-72 — the AI module for the web build: Firebase AI Logic's JS SDK with
 * hybrid inference. On desktop Chrome (139+) the on-device model is Gemini
 * Nano through Chrome's Prompt API (`LanguageModel`); elsewhere only the
 * cloud answers. Same contract as the Kotlin module, so `lib/ai`, the
 * sentence reader and AI diagnostics work unchanged.
 *
 * Configuration comes from public EXPO_PUBLIC_FIREBASE_* values (a web app
 * registered in the Firebase project). App Check: reCAPTCHA Enterprise in the
 * published web build; in development (`__DEV__`, or without a site key) the
 * debug provider, with a token kept in localStorage that AI diagnostics shows
 * for registering in the console. The reCAPTCHA key is bound to the public
 * domain and never to localhost, so development cannot use it.
 * Without the Firebase config the module is null, like on Expo Go.
 */

const env = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    appId: process.env.EXPO_PUBLIC_FIREBASE_WEB_APP_ID,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    recaptchaSiteKey: process.env.EXPO_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY,
};

const DEBUG_TOKEN_KEY = 'farallones.appCheckDebugToken';

/** Debug App Check in development, or whenever there is no reCAPTCHA key. */
const useDebugAppCheck = () => (typeof __DEV__ !== 'undefined' && __DEV__) || !env.recaptchaSiteKey;

/**
 * The on-device session declares text in English (instructions) and
 * Spanish (sentences, answers). The SDK's default also expects images,
 * which Chrome may not offer on every machine.
 */
const ON_DEVICE_PARAMS: HybridParams['onDeviceParams'] = {
    createOptions: {
        expectedInputs: [{ type: 'text', languages: ['en', 'es'] }],
        expectedOutputs: [{ type: 'text', languages: ['es'] }],
    },
};

type PromptApi = { availability(options?: unknown): Promise<NativeAvailability> };
const promptApi = (): PromptApi | undefined => (globalThis as { LanguageModel?: PromptApi }).LanguageModel;

function nativeError(code: string): Error {
    return Object.assign(new Error(code), { code });
}

/** Maps SDK failures to the codes the native modules use; never carries prompt text. */
function toNativeError(error: unknown, mode: NativeGenerateRequest['mode'] | null): Error {
    if (typeof navigator !== 'undefined' && navigator.onLine === false && mode !== 'only_on_device') {
        return nativeError('ERR_NETWORK');
    }
    if (error instanceof AIError) {
        const message = error.message.toLowerCase();
        // The free tier's requests-per-minute limit, or Gemini under high
        // demand (HTTP 500/503). The SDK's message names the firebasevertexai
        // API, so this check goes before "disabled".
        if (error.customErrorData?.status === 429 || message.includes('429') || message.includes('resource exhausted') || message.includes('quota') || message.includes('high demand') || message.includes('overloaded')) {
            return nativeError('ERR_BUSY');
        }
        if (error.code === 'api-not-enabled' && mode === 'only_on_device') return nativeError('ERR_ON_DEVICE_UNAVAILABLE');
        if (error.code === 'api-not-enabled' || message.includes('firebasevertexai') || message.includes('has not been used')) {
            return nativeError('ERR_SERVICE_DISABLED');
        }
        if (message.includes('app check') || message.includes('appcheck')) return nativeError('ERR_APP_CHECK');
        if (error.code === 'fetch-error') return nativeError('ERR_NETWORK');
        if (error.code === 'request-error' || error.code === 'invalid-content') return nativeError('ERR_INVALID_REQUEST');
    }
    return nativeError('ERR_UNKNOWN');
}

function appCheckDebugToken(): string {
    const stored = localStorage.getItem(DEBUG_TOKEN_KEY);
    if (stored) return stored;
    const token = crypto.randomUUID();
    localStorage.setItem(DEBUG_TOKEN_KEY, token);
    return token;
}

let firebase: { app: FirebaseApp; ai: AI; provider: NativeConfig['appCheckProvider'] } | null = null;

function setup() {
    if (firebase) return firebase;
    const app = getApps().length
        ? getApp()
        : initializeApp({ apiKey: env.apiKey, appId: env.appId, projectId: env.projectId, messagingSenderId: env.messagingSenderId });
    let provider: NativeConfig['appCheckProvider'] = 'recaptcha_enterprise';
    if (useDebugAppCheck()) {
        // The App Check SDK reads this global before its first token request.
        (globalThis as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string }).FIREBASE_APPCHECK_DEBUG_TOKEN = appCheckDebugToken();
        provider = 'debug';
    }
    initializeAppCheck(app, {
        // With a debug token set, the site key is never used.
        provider: new ReCaptchaEnterpriseProvider(env.recaptchaSiteKey ?? 'debug'),
        isTokenAutoRefreshEnabled: true,
    });
    firebase = { app, ai: getAI(app, { backend: new GoogleAIBackend() }), provider };
    return firebase;
}

/**
 * With a schema, both models are held to it: Chrome's Prompt API through
 * `responseConstraint` (plus topK 1, its least random setting) and Gemini in
 * the cloud through `responseJsonSchema`. Gemini 3.x ignores temperature and
 * topK, so the cloud gets no sampling settings.
 */
function model(options: NativeModelOptions, mode: NativeGenerateRequest['mode'], responseSchema?: Record<string, unknown>) {
    return getGenerativeModel(setup().ai, {
        mode,
        inCloudParams: {
            model: options.cloudModel,
            ...(responseSchema ? { generationConfig: { responseMimeType: 'application/json', responseJsonSchema: responseSchema } } : {}),
        },
        onDeviceParams: responseSchema
            ? ({
                  // Chrome takes topK/temperature at session creation; the SDK's types omit them.
                  createOptions: { ...ON_DEVICE_PARAMS?.createOptions, topK: 1, temperature: 0.1 },
                  promptOptions: { responseConstraint: responseSchema },
              } as HybridParams['onDeviceParams'])
            : ON_DEVICE_PARAMS,
    });
}

/** A session held open by `warmUp()`: while it lives, Chrome keeps the model loaded. */
let warmSession: { destroy(): void } | null = null;

const listeners = new Set<(progress: NativeDownloadProgress) => void>();
const emit = (progress: NativeDownloadProgress) => listeners.forEach((listener) => listener(progress));

const web: FarallonesAiNativeModule = {
    getConfig: () => ({ appCheckProvider: firebase?.provider ?? (useDebugAppCheck() ? 'debug' : 'recaptcha_enterprise'), platform: 'web' }),

    async getAvailability() {
        const api = promptApi();
        if (!api) return 'unavailable';
        try {
            return await api.availability(ON_DEVICE_PARAMS?.createOptions);
        } catch {
            return 'unavailable';
        }
    },

    /** Must run from a click: Chrome only starts the download on a user gesture. */
    async prepare(options) {
        if (!promptApi()) throw nativeError('ERR_ON_DEVICE_UNAVAILABLE');
        emit({ state: 'started', bytesDownloaded: 0, bytesTotal: 0, fraction: 0 });
        try {
            await model(options, 'only_on_device').initializeDeviceModel((fraction) =>
                emit({ state: 'downloading', bytesDownloaded: 0, bytesTotal: 0, fraction }),
            );
            emit({ state: 'completed', bytesDownloaded: 0, bytesTotal: 0, fraction: 1 });
            return true;
        } catch (error) {
            emit({ state: 'failed', bytesDownloaded: 0, bytesTotal: 0 });
            throw toNativeError(error, 'only_on_device');
        }
    },

    async generate(request: NativeGenerateRequest): Promise<NativeGenerateResult> {
        if (request.mode === 'only_on_device' && !promptApi()) throw nativeError('ERR_ON_DEVICE_UNAVAILABLE');
        const started = performance.now();
        try {
            const result = await model(request, request.mode, request.responseSchema).generateContent(request.prompt);
            return {
                text: result.response.text(),
                source: result.response.inferenceSource === InferenceSource.ON_DEVICE ? 'on_device' : 'cloud',
                ms: Math.round(performance.now() - started),
            };
        } catch (error) {
            throw toNativeError(error, request.mode);
        }
    },

    async warmUp() {
        const api = promptApi() as (PromptApi & { create?(options?: unknown): Promise<{ destroy(): void }> }) | undefined;
        if (!api?.create || warmSession) return;
        try {
            // Only when the model is already on this machine: create() would otherwise start a download.
            if ((await api.availability(ON_DEVICE_PARAMS?.createOptions)) !== 'available') return;
            warmSession = await api.create(ON_DEVICE_PARAMS?.createOptions);
        } catch {
            warmSession = null;
        }
    },

    release() {
        warmSession?.destroy();
        warmSession = null;
    },

    async getAppCheckDebugToken() {
        setup();
        return firebase?.provider === 'debug' ? appCheckDebugToken() : null;
    },

    addListener(_event, listener) {
        listeners.add(listener);
        return { remove: () => listeners.delete(listener) };
    },
};

/** Null until the web app's Firebase config is set, so screens hide the AI. */
export const FarallonesAi: FarallonesAiNativeModule | null = env.apiKey && env.appId && env.projectId ? web : null;
