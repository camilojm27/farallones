import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { FarallonesAiNativeModule, NativeGenerateRequest } from './types';

/**
 * FARA-72 — raw bridge to the native module. Screens use `lib/ai` instead,
 * which adds modes, JSON validation and typed errors.
 */

export * from './types';

/**
 * Adds `x-order` (the property names in order) to every object in a JSON
 * Schema. The bridge to Swift turns objects into dictionaries without key
 * order, and Apple's model fills the fields in the order it is given.
 */
export function withPropertyOrder(schema: unknown): unknown {
    if (Array.isArray(schema)) return schema.map(withPropertyOrder);
    if (!schema || typeof schema !== 'object') return schema;
    const entries = Object.entries(schema as Record<string, unknown>).map(([key, value]) => [key, withPropertyOrder(value)] as const);
    const result: Record<string, unknown> = Object.fromEntries(entries);
    const properties = result.properties;
    if (result.type === 'object' && properties && typeof properties === 'object' && !Array.isArray(properties)) {
        result['x-order'] = Object.keys(properties);
    }
    return result;
}

/** On iOS, `generate` sends the schema with its property order. */
function forIos(native: FarallonesAiNativeModule): FarallonesAiNativeModule {
    return new Proxy(native, {
        get(target, property) {
            if (property === 'generate') {
                return (request: NativeGenerateRequest) =>
                    target.generate(
                        request.responseSchema
                            ? { ...request, responseSchema: withPropertyOrder(request.responseSchema) as Record<string, unknown> }
                            : request,
                    );
            }
            const value = Reflect.get(target, property);
            return typeof value === 'function' ? value.bind(target) : value;
        },
    });
}

const native = requireOptionalNativeModule<FarallonesAiNativeModule>('FarallonesAi');

/** Null on web and in Expo Go, where the native code is not built in. */
export const FarallonesAi = native && Platform.OS === 'ios' ? forIos(native) : native;
