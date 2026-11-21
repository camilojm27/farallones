const { AndroidConfig, withAndroidManifest, withGradleProperties } = require('expo/config-plugins');

/**
 * FARA-72 — native setup for the farallones-ai module.
 *
 * - minSdk 26: `firebase-ai-ondevice` pulls in ML Kit's Prompt API, which
 *   needs API 26 (Expo defaults to 24). Never lowers a higher value.
 * - App Check provider, written to the manifest and read by the module:
 *   `play_integrity` for store builds, `debug` for development builds and the
 *   judges' APK. FARALLONES_APP_CHECK_PROVIDER wins; otherwise only the EAS
 *   `production` profile gets Play Integrity.
 */
const MIN_SDK = 26;
// firebase-ai 18.2 and ML Kit GenAI ship Kotlin 2.4 metadata (and pull
// kotlin-stdlib 2.4 into the whole app); React Native's default 2.2
// compiler cannot read it.
const KOTLIN_VERSION = '2.4.0';
const PROVIDER_KEY = 'tech.vestigio.farallones.APP_CHECK_PROVIDER';
const PROVIDERS = ['debug', 'play_integrity'];

function appCheckProvider() {
    const explicit = process.env.FARALLONES_APP_CHECK_PROVIDER?.trim();
    if (explicit) {
        if (!PROVIDERS.includes(explicit)) {
            throw new Error(`FARALLONES_APP_CHECK_PROVIDER must be one of ${PROVIDERS.join(', ')}, got "${explicit}"`);
        }
        return explicit;
    }
    return process.env.EAS_BUILD_PROFILE === 'production' ? 'play_integrity' : 'debug';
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
        AndroidConfig.Manifest.addMetaDataItemToMainApplication(application, PROVIDER_KEY, appCheckProvider());
        return mod;
    });

module.exports = function withFarallonesAi(config) {
    return withAppCheckProvider(withMinSdk(config));
};
