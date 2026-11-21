import { requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

/**
 * FARA-72 — raw bridge to the native module. Screens use `lib/ai` instead,
 * which adds modes, JSON validation and typed errors.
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
}

export interface NativeConfig {
    appCheckProvider: 'debug' | 'play_integrity' | 'none';
    platform: 'android' | 'ios';
}

interface FarallonesAiNativeModule {
    getConfig(): NativeConfig;
    getAvailability(options: NativeModelOptions): Promise<NativeAvailability>;
    prepare(options: NativeModelOptions): Promise<boolean>;
    generate(request: NativeGenerateRequest): Promise<NativeGenerateResult>;
    getAppCheckDebugToken(): Promise<string | null>;
    addListener(event: 'onDownloadProgress', listener: (progress: NativeDownloadProgress) => void): EventSubscription;
}

/** Null on web and in Expo Go, where the native code is not built in. */
export const FarallonesAi = requireOptionalNativeModule<FarallonesAiNativeModule>('FarallonesAi');
