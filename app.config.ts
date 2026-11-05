import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Layers environment-dependent settings over app.json.
 *
 * iOS Universal Links need the Associated Domains entitlement, and Xcode only
 * grants an entitlement to a signed build, even on the simulator. A machine
 * without an Apple Developer team would otherwise fail with "No code signing
 * certificates are available". So the entitlement ships only when a team is
 * known: APPLE_TEAM_ID in .env (local device builds) or an EAS build. Without
 * it, links still open the app through the farallones:// scheme.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const teamId = process.env.APPLE_TEAM_ID?.trim();
  const signed = Boolean(teamId) || process.env.EAS_BUILD === 'true';
  const { associatedDomains, ...ios } = config.ios ?? {};

  return {
    ...config,
    name: config.name ?? 'farallones',
    slug: config.slug ?? 'farallones',
    ios: {
      ...ios,
      ...(teamId ? { appleTeamId: teamId } : {}),
      ...(signed ? { associatedDomains } : {}),
    },
  };
};
