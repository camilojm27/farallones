import * as SecureStore from 'expo-secure-store';

/**
 * Key-value storage for the session token and cached user. On iOS and
 * Android it is the Keychain / Keystore via expo-secure-store; the web build
 * (`secureStore.web.ts`) uses localStorage, since the browser has no
 * equivalent.
 */
export const getItemAsync = (key: string) => SecureStore.getItemAsync(key);
export const setItemAsync = (key: string, value: string) => SecureStore.setItemAsync(key, value);
export const deleteItemAsync = (key: string) => SecureStore.deleteItemAsync(key);
