/**
 * FARA-77 — the config plugin's choices for iOS: which App Check provider a
 * build gets, and when the iOS Firebase config is used.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const plugin = require('../app.plugin.js');

const env = { ...process.env };
afterEach(() => {
    process.env = { ...env };
});

it.each([
    [{}, 'debug', 'debug'],
    [{ EAS_BUILD_PROFILE: 'production' }, 'app_attest', 'play_integrity'],
    [{ EAS_BUILD_PROFILE: 'production', FARALLONES_APP_CHECK_PROVIDER: 'debug' }, 'debug', 'debug'],
    [{ FARALLONES_APP_CHECK_PROVIDER: 'play_integrity' }, 'app_attest', 'play_integrity'],
])('with %j iOS gets %s and Android %s', (vars, ios, android) => {
    delete process.env.EAS_BUILD_PROFILE;
    delete process.env.FARALLONES_APP_CHECK_PROVIDER;
    Object.assign(process.env, vars);
    expect(plugin.appCheckProvider('ios')).toBe(ios);
    expect(plugin.appCheckProvider('android')).toBe(android);
});

it('rejects an unknown provider', () => {
    process.env.FARALLONES_APP_CHECK_PROVIDER = 'safetynet';
    expect(() => plugin.appCheckProvider('ios')).toThrow(/must be one of/);
});

it('uses GoogleService-Info.plist only when the file exists', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fara-plugin-'));
    const config = { name: 'x', slug: 'x', ios: { bundleIdentifier: 'b' }, _internal: { projectRoot: root } };

    expect(plugin.withIosFirebaseConfig(config).ios.googleServicesFile).toBeUndefined();

    fs.writeFileSync(path.join(root, 'GoogleService-Info.plist'), '<plist/>');
    expect(plugin.withIosFirebaseConfig(config).ios.googleServicesFile).toBe('./GoogleService-Info.plist');
});

describe('fixed App Check debug secret (judges APK)', () => {
    const secret = '0b6c5d1e-2f3a-4b5c-8d9e-0f1a2b3c4d5e';

    it('is used only by debug builds', () => {
        process.env.FARALLONES_APP_CHECK_DEBUG_SECRET = secret;
        expect(plugin.appCheckDebugSecret('debug')).toBe(secret);
        expect(plugin.appCheckDebugSecret('play_integrity')).toBeNull();
    });

    it('is optional', () => {
        delete process.env.FARALLONES_APP_CHECK_DEBUG_SECRET;
        expect(plugin.appCheckDebugSecret('debug')).toBeNull();
    });

    it('must be a UUID', () => {
        process.env.FARALLONES_APP_CHECK_DEBUG_SECRET = 'not-a-uuid';
        expect(() => plugin.appCheckDebugSecret('debug')).toThrow(/must be a UUID/);
    });
});
