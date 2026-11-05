const { withDangerousMod } = require('expo/config-plugins');
const { copyFileSync, existsSync, chmodSync } = require('node:fs');
const { homedir } = require('node:os');
const { join } = require('node:path');

// Local builds use this developer's certificate instead of Expo's shared
// template key. EAS continues to manage its own signing credentials.
module.exports = function withLocalAndroidSigning(config) {
  if (process.env.EAS_BUILD === 'true') {
    return config;
  }

  const source = process.env.ANDROID_DEBUG_KEYSTORE || join(homedir(), '.android', 'debug.keystore');
  if (!existsSync(source)) {
    return config;
  }

  return withDangerousMod(config, ['android', async (mod) => {
    const destination = join(mod.modRequest.platformProjectRoot, 'app', 'debug.keystore');
    copyFileSync(source, destination);
    chmodSync(destination, 0o600);
    return mod;
  }]);
};
