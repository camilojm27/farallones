import fs from 'fs';
import path from 'path';

import en from '../locales/en.json';
import es from '../locales/es.json';

/**
 * Keeps the translation catalog and the screens honest about each other.
 *
 * Both directions have gone wrong in this codebase. A key referenced in code
 * but missing from a bundle renders blank or falls back to the other language.
 * A key defined but referenced nowhere is worse than dead weight: it is the
 * footprint of a screen that hardcoded its own wording while the translation
 * sat right there unused, which is exactly how a Spanish literal survived in
 * the dynamic-field editor.
 */

/** Resolved at runtime from a key the backend sends, never written literally. */
const RUNTIME_NAMESPACES = [/^profile\.fields\./, /^enums\./];

/** i18next resolves `key_one` / `key_other` from the bare `key`. */
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

type Bundle = Record<string, unknown>;

function flatten(node: Bundle, prefix = ''): Array<[string, string]> {
    return Object.entries(node).flatMap(([key, value]) => {
        const full = `${prefix}${key}`;

        return value !== null && typeof value === 'object'
            ? flatten(value as Bundle, `${full}.`)
            : ([[full, String(value)]] as Array<[string, string]>);
    });
}

function sourceFiles(root: string): string[] {
    return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(root, entry.name);

        if (entry.isDirectory()) {
            return entry.name === '__tests__' ? [] : sourceFiles(full);
        }

        return /\.tsx?$/.test(entry.name) ? [full] : [];
    });
}

const projectRoot = path.resolve(__dirname, '..', '..');

const code = ['app', 'components', 'hooks', 'services', 'utils']
    .flatMap((dir) => sourceFiles(path.join(projectRoot, dir)))
    .map((file) => fs.readFileSync(file, 'utf8'))
    .join('\n');

/**
 * Every key the code names. Matching on the quoted string rather than on
 * `t(...)` is deliberate: plenty of keys travel through an option table
 * (`{ value: 'public_request', subtitleKey: 'createCommunity.publicSubtitle' }`)
 * and only reach `t` much later.
 */
const referenced = new Set(
    [...code.matchAll(/['"`]([a-zA-Z][\w]*(?:\.[\w]+)+)['"`]/g)].map((match) => match[1]),
);

/**
 * A key counts as used when the code names it, names a parent it consumes
 * whole (`t('eventForm.months', { returnObjects: true })`), or names the bare
 * form of a plural.
 */
function isUsed(key: string): boolean {
    if (referenced.has(key) || referenced.has(key.replace(PLURAL_SUFFIX, ''))) {
        return true;
    }

    return [...referenced].some((candidate) => key.startsWith(`${candidate}.`));
}

const bundles: Array<[string, Bundle]> = [
    ['es', es as Bundle],
    ['en', en as Bundle],
];

function isRuntimeKey(key: string): boolean {
    return RUNTIME_NAMESPACES.some((pattern) => pattern.test(key));
}

describe('every key the screens ask for exists', () => {
    it.each(bundles)('%s defines all referenced keys', (_name, bundle) => {
        const defined = new Set(flatten(bundle).map(([key]) => key));

        // Only keys that name a namespace the catalog owns; the sweep above
        // also picks up file paths and other dotted strings.
        const namespaces = new Set(Object.keys(bundle));

        const missing = [...referenced].filter(
            (key) =>
                namespaces.has(key.split('.')[0]) &&
                !defined.has(key) &&
                !isRuntimeKey(key) &&
                // A plural is defined under its suffixed forms.
                ![...defined].some((candidate) => candidate.replace(PLURAL_SUFFIX, '') === key) &&
                // A parent consumed whole is defined by its children.
                ![...defined].some((candidate) => candidate.startsWith(`${key}.`)),
        );

        expect(missing).toEqual([]);
    });
});

describe('every key in the catalog is actually used', () => {
    it.each(bundles)('%s carries no unreferenced key', (_name, bundle) => {
        const unused = flatten(bundle)
            .map(([key]) => key)
            .filter((key) => !isRuntimeKey(key) && !isUsed(key));

        expect(unused).toEqual([]);
    });
});

describe('the two bundles describe the same product', () => {
    it('defines the same key set in both languages', () => {
        const [esKeys, enKeys] = bundles.map(([, bundle]) =>
            flatten(bundle)
                .map(([key]) => key)
                .sort(),
        );

        expect(esKeys).toEqual(enKeys);
    });

    it('leaves no empty translation', () => {
        bundles.forEach(([name, bundle]) =>
            flatten(bundle).forEach(([key, value]) =>
                expect(`${name}:${key}=${value.trim()}`).not.toMatch(/=$/),
            ),
        );
    });
});
