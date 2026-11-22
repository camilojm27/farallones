import type { TrailPack } from '../../types';
import { deleteItemAsync, getItemAsync, setItemAsync } from '../../utils/secureStore';

/**
 * FARA-73 — the trail pack and the roll call, kept only on this phone.
 *
 * Both live in SecureStore: the Android Keystore and the iOS Keychain encrypt
 * them with a key that never leaves the device. SecureStore refuses values
 * over about 2 KB on some systems, so each value is written as ASCII-only
 * JSON in chunks under that size. (The web build has no keystore: there it
 * is localStorage, like the session token.)
 *
 * The pack is deleted by hand, on logout, or once `delete_after` passes
 * (24 h after the outing ends). Marks still waiting to upload outlive the
 * pack (they hold ids and booleans, no health data) until they are uploaded.
 */

const CHUNK = 1800;
const INDEX_KEY = 'trail.index';

const packKey = (eventId: number) => `trail.pack.${eventId}`;
const marksKey = (eventId: number) => `trail.marks.${eventId}`;

/** JSON with every non-ASCII character escaped, so one character is one byte. */
function asciiJson(value: unknown): string {
    return JSON.stringify(value).replace(/[\u007f-￿]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

async function chunkCount(key: string): Promise<number> {
    const count = Number(await getItemAsync(`${key}.n`));
    return Number.isInteger(count) && count > 0 ? count : 0;
}

export async function writeSecureJson(key: string, value: unknown): Promise<void> {
    const text = asciiJson(value);
    const previous = await chunkCount(key);
    const count = Math.max(1, Math.ceil(text.length / CHUNK));
    for (let i = 0; i < count; i++) await setItemAsync(`${key}.${i}`, text.slice(i * CHUNK, (i + 1) * CHUNK));
    await setItemAsync(`${key}.n`, String(count));
    for (let i = count; i < previous; i++) await deleteItemAsync(`${key}.${i}`);
}

export async function readSecureJson<T>(key: string): Promise<T | null> {
    const count = await chunkCount(key);
    if (!count) return null;
    let text = '';
    for (let i = 0; i < count; i++) {
        const part = await getItemAsync(`${key}.${i}`);
        if (part === null) return null;
        text += part;
    }
    try {
        return JSON.parse(text) as T;
    } catch {
        return null;
    }
}

export async function deleteSecureJson(key: string): Promise<void> {
    const count = await chunkCount(key);
    for (let i = 0; i < count; i++) await deleteItemAsync(`${key}.${i}`);
    await deleteItemAsync(`${key}.n`);
}

/** One roll-call mark on the phone. `uploaded` turns true once the server has it. */
export interface StoredMark {
    attended: boolean | null;
    markedAt: string;
    uploaded: boolean;
}

export type StoredMarks = Record<number, StoredMark>;

/** What the phone keeps per outing, to find packs and pending marks without the network. */
interface IndexEntry {
    eventId: number;
    deleteAfter: string;
    hasPack: boolean;
}

type TrailIndex = Record<string, IndexEntry>;

async function readIndex(): Promise<TrailIndex> {
    return (await readSecureJson<TrailIndex>(INDEX_KEY)) ?? {};
}

async function writeIndex(index: TrailIndex): Promise<void> {
    if (Object.keys(index).length) await writeSecureJson(INDEX_KEY, index);
    else await deleteSecureJson(INDEX_KEY);
}

export async function savePack(pack: TrailPack): Promise<void> {
    await writeSecureJson(packKey(pack.event.id), pack);
    const index = await readIndex();
    index[pack.event.slug] = { eventId: pack.event.id, deleteAfter: pack.delete_after, hasPack: true };
    await writeIndex(index);
}

export async function loadPack(slug: string): Promise<TrailPack | null> {
    const entry = (await readIndex())[slug];
    if (!entry?.hasPack) return null;
    if (Date.parse(entry.deleteAfter) <= Date.now()) {
        await purgeExpired();
        return null;
    }
    return readSecureJson<TrailPack>(packKey(entry.eventId));
}

export async function loadMarks(slug: string): Promise<StoredMarks> {
    const entry = (await readIndex())[slug];
    if (!entry) return {};
    return (await readSecureJson<StoredMarks>(marksKey(entry.eventId))) ?? {};
}

export async function saveMarks(slug: string, marks: StoredMarks): Promise<void> {
    const index = await readIndex();
    const entry = index[slug];
    if (!entry) return;
    // The pack is gone and everything uploaded: nothing left to keep.
    if (!entry.hasPack && Object.values(marks).every((mark) => mark.uploaded)) {
        await deleteSecureJson(marksKey(entry.eventId));
        delete index[slug];
        await writeIndex(index);
        return;
    }
    await writeSecureJson(marksKey(entry.eventId), marks);
}

/** Deletes the pack of one outing. Pending marks stay until they upload. */
export async function deletePack(slug: string): Promise<void> {
    const index = await readIndex();
    const entry = index[slug];
    if (!entry) return;
    await deleteSecureJson(packKey(entry.eventId));
    const marks = (await readSecureJson<StoredMarks>(marksKey(entry.eventId))) ?? {};
    if (Object.values(marks).some((mark) => !mark.uploaded)) {
        index[slug] = { ...entry, hasPack: false };
    } else {
        await deleteSecureJson(marksKey(entry.eventId));
        delete index[slug];
    }
    await writeIndex(index);
}

/** Outings with a pack or with marks still to upload. */
export async function trailSlugs(): Promise<string[]> {
    return Object.keys(await readIndex());
}

/** Deletes every pack past its `delete_after`, and marks already uploaded for outings without a pack. */
export async function purgeExpired(now = Date.now()): Promise<void> {
    const index = await readIndex();
    for (const [slug, entry] of Object.entries(index)) {
        if (entry.hasPack && Date.parse(entry.deleteAfter) <= now) await deletePack(slug);
    }
}

/** Removes everything the trail mode stored. On logout, so the next person on this phone sees nothing. */
export async function clearAllTrailData(): Promise<void> {
    const index = await readIndex();
    for (const entry of Object.values(index)) {
        await deleteSecureJson(packKey(entry.eventId));
        await deleteSecureJson(marksKey(entry.eventId));
    }
    await deleteSecureJson(INDEX_KEY);
}
