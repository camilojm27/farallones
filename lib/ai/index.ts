import { z } from 'zod';
import {
    FarallonesAi,
    type NativeDownloadProgress,
    type NativeGenerateResult,
    type NativeModelOptions,
} from '../../modules/farallones-ai';

/**
 * FARA-72 — the app's AI: Firebase AI Logic with hybrid inference.
 *
 * - `getAvailability()` tells a screen whether this phone has the local model.
 * - `prepare()` downloads it, reporting progress.
 * - `generate()` runs a prompt in one of four modes and says who answered
 *   (`source`, as reported by the SDK) and how long it took.
 *
 * Structured output is validated here with zod: on Android the on-device
 * model only produces structured output for compile-time Kotlin classes, so
 * the prompt asks for JSON and the answer is checked in JS, the same way for
 * phone and cloud.
 *
 * Privacy: prompts and answers are never logged, and errors never carry
 * them, so they cannot reach Sentry.
 */

/** Cloud model for the Gemini Developer API (stable, cost-efficient). */
export const CLOUD_MODEL = 'gemini-3.5-flash-lite';

/**
 * Local model channel. `stable` (Gemini Nano 3 or 2) works on any supported
 * phone; `preview` (Gemini Nano 4) needs the AICore Developer Preview.
 */
export const ON_DEVICE_MODEL: NativeModelOptions['onDeviceModel'] = 'stable';

const modelOptions: NativeModelOptions = { cloudModel: CLOUD_MODEL, onDeviceModel: ON_DEVICE_MODEL };

export type InferenceMode = 'only_on_device' | 'prefer_on_device' | 'prefer_in_cloud' | 'only_in_cloud';
export type Availability = 'available' | 'downloadable' | 'downloading' | 'unavailable';
export type AiSource = NativeGenerateResult['source'];
export type DownloadProgress = NativeDownloadProgress;

export const INFERENCE_MODES: readonly InferenceMode[] = ['only_on_device', 'prefer_on_device', 'prefer_in_cloud', 'only_in_cloud'];

export type AiErrorCode =
    | 'not_supported'
    | 'on_device_unavailable'
    | 'network'
    | 'app_check'
    | 'service_disabled'
    | 'busy'
    | 'invalid_format'
    | 'invalid_request'
    | 'unknown';

const NATIVE_CODES: Record<string, AiErrorCode> = {
    ERR_ON_DEVICE_UNAVAILABLE: 'on_device_unavailable',
    ERR_NETWORK: 'network',
    ERR_APP_CHECK: 'app_check',
    ERR_SERVICE_DISABLED: 'service_disabled',
    ERR_BUSY: 'busy',
    ERR_INVALID_REQUEST: 'invalid_request',
    // iOS without GoogleService-Info.plist: only the phone's model works.
    ERR_NOT_CONFIGURED: 'not_supported',
};

/** A failure a screen can explain. Deliberately carries no prompt or answer text. */
export class AiError extends Error {
    readonly code: AiErrorCode;

    constructor(code: AiErrorCode) {
        super(`AI request failed: ${code}`);
        this.name = 'AiError';
        this.code = code;
    }
}

function toAiError(error: unknown): AiError {
    if (error instanceof AiError) return error;
    const nativeCode = (error as { code?: unknown } | null)?.code;
    return new AiError((typeof nativeCode === 'string' && NATIVE_CODES[nativeCode]) || 'unknown');
}

function native() {
    if (!FarallonesAi) throw new AiError('not_supported');
    return FarallonesAi;
}

export async function getAvailability(): Promise<Availability> {
    if (!FarallonesAi) return 'unavailable';
    try {
        return await FarallonesAi.getAvailability(modelOptions);
    } catch {
        return 'unavailable';
    }
}

/** Downloads the on-device model. Resolves when it is ready. */
export async function prepare(onProgress?: (progress: DownloadProgress) => void): Promise<void> {
    const module = native();
    const subscription = onProgress ? module.addListener('onDownloadProgress', onProgress) : null;
    try {
        await module.prepare(modelOptions);
    } catch (error) {
        throw toAiError(error);
    } finally {
        subscription?.remove();
    }
}

export interface GenerateOptions<T> {
    prompt: string;
    /** Instructions that frame the prompt; sent ahead of it as plain text. */
    system?: string;
    mode: InferenceMode;
    /** When given, the answer must be JSON that passes this schema. */
    schema?: z.ZodType<T>;
}

export interface GenerateResult<T> {
    text: string;
    /** Parsed and validated answer; null when no schema was given. */
    json: T | null;
    source: AiSource;
    ms: number;
}

export function buildPrompt(prompt: string, system?: string, schema?: z.ZodType<unknown>): string {
    const parts: string[] = [];
    if (system?.trim()) parts.push(system.trim());
    parts.push(prompt.trim());
    if (schema) {
        parts.push(
            'Respond only with a JSON object, no prose and no code fences, that matches this JSON Schema:\n' +
                JSON.stringify(z.toJSONSchema(schema)),
        );
    }
    return parts.join('\n\n');
}

/** The schema as plain JSON Schema for the models, without the `$schema` meta key they reject. */
export function responseSchemaFor(schema: z.ZodType<unknown>): Record<string, unknown> {
    const { $schema: _meta, ...json } = z.toJSONSchema(schema) as Record<string, unknown>;
    return json;
}

/** Pulls the JSON object out of a model answer (tolerates code fences or stray prose). */
export function extractJson(text: string): unknown {
    const unfenced = text.replace(/```(?:json)?/gi, '');
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start === -1 || end <= start) throw new AiError('invalid_format');
    try {
        return JSON.parse(unfenced.slice(start, end + 1));
    } catch {
        throw new AiError('invalid_format');
    }
}

export async function generate<T = never>({ prompt, system, mode, schema }: GenerateOptions<T>): Promise<GenerateResult<T>> {
    if (!prompt.trim()) throw new AiError('invalid_request');
    const module = native();

    let result: NativeGenerateResult;
    try {
        result = await module.generate({
            ...modelOptions,
            mode,
            prompt: buildPrompt(prompt, system, schema),
            ...(schema ? { responseSchema: responseSchemaFor(schema) } : {}),
        });
    } catch (error) {
        throw toAiError(error);
    }

    let json: T | null = null;
    if (schema) {
        const parsed = schema.safeParse(extractJson(result.text));
        if (!parsed.success) throw new AiError('invalid_format');
        json = parsed.data;
    }
    return { text: result.text, json, source: result.source, ms: result.ms };
}

/** Loads the on-device model ahead of time where the platform supports it. Never throws. */
export async function warmUp(): Promise<void> {
    try {
        await FarallonesAi?.warmUp?.();
    } catch {
        // Warming is an optimization; a reading still works without it.
    }
}

/** Lets the platform unload the model warmed by `warmUp()`. */
export function release(): void {
    FarallonesAi?.release?.();
}

export function getAiConfig() {
    return FarallonesAi?.getConfig() ?? { appCheckProvider: 'none' as const, platform: null };
}

/** The App Check debug secret to register in the Firebase console (debug provider only). */
export async function getAppCheckDebugToken(): Promise<string | null> {
    if (!FarallonesAi) return null;
    try {
        return await FarallonesAi.getAppCheckDebugToken();
    } catch {
        return null;
    }
}
