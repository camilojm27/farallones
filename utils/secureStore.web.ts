/**
 * Web build of `secureStore.ts`. Browsers have no Keychain: the token lives
 * in localStorage, which is fine for the development and demo web build
 * (AI diagnostics in Chrome) but is not a hardened store.
 */
const storage = (): Storage | null => (typeof localStorage === 'undefined' ? null : localStorage);

export async function getItemAsync(key: string): Promise<string | null> {
    return storage()?.getItem(key) ?? null;
}

export async function setItemAsync(key: string, value: string): Promise<void> {
    storage()?.setItem(key, value);
}

export async function deleteItemAsync(key: string): Promise<void> {
    storage()?.removeItem(key);
}
