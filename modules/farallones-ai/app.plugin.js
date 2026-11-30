const fs = require('fs');
const path = require('path');
const { AndroidConfig, withAndroidManifest, withEntitlementsPlist, withGradleProperties, withInfoPlist } = require('expo/config-plugins');

/**
 * FARA-72 — native setup for the farallones-ai module.
 *
 * - minSdk 26: `firebase-ai-ondevice` pulls in ML Kit's Prompt API, which
 *   needs API 26 (Expo defaults to 24). Never lowers a higher value.
 * - App Check provider, written to the manifest (Android) and Info.plist
 *   (iOS) and read by the module: the store provider (Play Integrity, App
 *   Attest) for store builds, `debug` for development builds and the judges'
 *   APK. FARALLONES_APP_CHECK_PROVIDER wins (`debug`, or the store provider);
 *   otherwise only the EAS `production` profile gets the store provider.
 * - Android debug builds can ship a fixed App Check debug secret
 *   (FARALLONES_APP_CHECK_DEBUG_SECRET, an EAS secret, never in git), so the
 *   judges' APK works on any phone after registering that one token.
 * - iOS (FARA-77): App Attest builds get the App Attest entitlement, and
 *   `GoogleService-Info.plist` in the project root is used when present.
 *   Without it the iOS app still runs Apple's on-device model; only the
 *   cloud is off.
 */
const MIN_SDK = 26;
// firebase-ai 18.2 and ML Kit GenAI ship Kotlin 2.4 metadata (and pull
// kotlin-stdlib 2.4 into the whole app); React Native's default 2.2
// compiler cannot read it.
const KOTLIN_VERSION = '2.4.0';
const PROVIDER_KEY = 'tech.vestigio.farallones.APP_CHECK_PROVIDER';
const DEBUG_SECRET_KEY = 'tech.vestigio.farallones.APP_CHECK_DEBUG_SECRET';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IOS_PROVIDER_KEY = 'FarallonesAppCheckProvider';
const PROVIDERS = ['debug', 'play_integrity', 'app_attest'];
const IOS_FIREBASE_CONFIG = 'GoogleService-Info.plist';

/** `debug`, or the platform's store provider. */
function appCheckProvider(platform) {
    const store = platform === 'ios' ? 'app_attest' : 'play_integrity';
    const explicit = process.env.FARALLONES_APP_CHECK_PROVIDER?.trim();
    if (explicit) {
        if (!PROVIDERS.includes(explicit)) {
            throw new Error(`FARALLONES_APP_CHECK_PROVIDER must be one of ${PROVIDERS.join(', ')}, got "${explicit}"`);
        }
        return explicit === 'debug' ? 'debug' : store;
    }
    return process.env.EAS_BUILD_PROFILE === 'production' ? store : 'debug';
}

/** The fixed debug secret for debug builds, or null. Store builds never get one. */
function appCheckDebugSecret(provider) {
    const secret = process.env.FARALLONES_APP_CHECK_DEBUG_SECRET?.trim();
    if (!secret || provider !== 'debug') return null;
    if (!UUID.test(secret)) throw new Error('FARALLONES_APP_CHECK_DEBUG_SECRET must be a UUID (uuidgen)');
    return secret;
}

function compareVersions(a, b) {
    const left = String(a).split('.').map(Number);
    const right = String(b).split('.').map(Number);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
        const diff = (left[i] ?? 0) - (right[i] ?? 0);
        if (diff !== 0) return diff;
    }
    return 0;
}

/** Sets a gradle property to at least `minimum`; never lowers it. */
function raiseProperty(properties, key, minimum) {
    const existing = properties.find((item) => item.type === 'property' && item.key === key);
    if (!existing) {
        properties.push({ type: 'property', key, value: minimum });
    } else if (compareVersions(existing.value, minimum) < 0) {
        existing.value = minimum;
    }
}

const withMinSdk = (config) =>
    withGradleProperties(config, (mod) => {
        raiseProperty(mod.modResults, 'android.minSdkVersion', String(MIN_SDK));
        raiseProperty(mod.modResults, 'android.kotlinVersion', KOTLIN_VERSION);
        return mod;
    });

const withAppCheckProvider = (config) =>
    withAndroidManifest(config, (mod) => {
        const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
        const provider = appCheckProvider('android');
        AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, PROVIDER_KEY, provider);
        const secret = appCheckDebugSecret(provider);
        if (secret) {
            AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, DEBUG_SECRET_KEY, secret);
        } else {
            AndroidConfig.Manifest.removeMetaDataItemFromMainApplication(application, DEBUG_SECRET_KEY);
        }
        return mod;
    });

const withIosAppCheck = (config) => {
    const provider = appCheckProvider('ios');
    config = withInfoPlist(config, (mod) => {
        mod.modResults[IOS_PROVIDER_KEY] = provider;
        return mod;
    });
    if (provider !== 'app_attest') return config;
    return withEntitlementsPlist(config, (mod) => {
        // App Check rejects tokens from the App Attest sandbox.
        mod.modResults['com.apple.developer.devicecheck.appattest-environment'] = 'production';
        return mod;
    });
};

/** Uses ./GoogleService-Info.plist when it exists and app.json names none. */
const withIosFirebaseConfig = (config) => {
    const root = config._internal?.projectRoot ?? process.cwd();
    if (config.ios?.googleServicesFile || !fs.existsSync(path.join(root, IOS_FIREBASE_CONFIG))) return config;
    return { ...config, ios: { ...config.ios, googleServicesFile: `./${IOS_FIREBASE_CONFIG}` } };
};

module.exports = function withFarallonesAi(config) {
    return withIosAppCheck(withIosFirebaseConfig(withAppCheckProvider(withMinSdk(config))));
};

// For tests.
module.exports.appCheckProvider = appCheckProvider;
module.exports.appCheckDebugSecret = appCheckDebugSecret;
module.exports.withIosFirebaseConfig = withIosFirebaseConfig;
