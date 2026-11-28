import type { EventSubscription } from 'expo-modules-core';

/**
 * FARA-72 — the contract every platform build of the AI module meets:
 * Kotlin on Android, Swift on iOS, and the Firebase JS SDK on web
 * (`index.web.ts`).
 */

export type NativeInferenceMode = 'only_on_device' | 'prefer_on_device' | 'prefer_in_cloud' | 'only_in_cloud';
export type NativeAvailability = 'available' | 'downloadable' | 'downloading' | 'unavailable';
export type NativeOnDeviceModel = 'stable' | 'preview';

export interface NativeModelOptions {
    cloudModel: string;
    onDeviceModel: NativeOnDeviceModel;
}

export interface NativeGenerateRequest extends NativeModelOptions {
    prompt: string;
    mode: NativeInferenceMode;
    /**
     * JSON Schema the answer must follow. The web build enforces it on both
     * models (Chrome's responseConstraint, Gemini's responseJsonSchema), and
     * so does iOS (Apple's guided generation, Gemini's responseJsonSchema);
     * the Android module ignores it for now and relies on the prompt.
     */
    responseSchema?: Record<string, unknown>;
}

export interface NativeGenerateResult {
    text: string;
    source: 'on_device' | 'cloud';
    ms: number;
}

export interface NativeDownloadProgress {
    state: 'started' | 'downloading' | 'completed' | 'failed';
    bytesDownloaded: number;
    bytesTotal: number;
    /** 0–1. Chrome reports only a fraction, so the web build sends bytes as 0. */
    fraction?: number;
}

export interface NativeConfig {
    appCheckProvider: 'debug' | 'play_integrity' | 'app_attest' | 'recaptcha_enterprise' | 'none';
    platform: 'android' | 'ios' | 'web';
}

export interface FarallonesAiNativeModule {
    getConfig(): NativeConfig;
    getAvailability(options: NativeModelOptions): Promise<NativeAvailability>;
    prepare(options: NativeModelOptions): Promise<boolean>;
    generate(request: NativeGenerateRequest): Promise<NativeGenerateResult>;
    getAppCheckDebugToken(): Promise<string | null>;
    /**
     * Optional (web and iOS): loads the on-device model ahead of a
     * request and keeps it in memory until `release()`, so the first reading
     * does not pay for loading it.
     */
    warmUp?(): Promise<void>;
    release?(): void;
    addListener(event: 'onDownloadProgress', listener: (progress: NativeDownloadProgress) => void): EventSubscription;
}
