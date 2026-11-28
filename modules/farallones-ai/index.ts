import { requireOptionalNativeModule } from 'expo-modules-core';
import type { FarallonesAiNativeModule } from './types';

/**
 * FARA-72 — raw bridge to the native module. Screens use `lib/ai` instead,
 * which adds modes, JSON validation and typed errors.
 */

export * from './types';

/** Null on web and in Expo Go, where the native code is not built in. */
export const FarallonesAi = requireOptionalNativeModule<FarallonesAiNativeModule>('FarallonesAi');
