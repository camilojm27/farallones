import i18n from "../i18n";

/**
 * Localized labels for backend reference codes. The backend always returns raw
 * canonical keys (`owner`, `going`, `CC`, …); these helpers turn them into the
 * user's language. Matching is case-insensitive and unknown codes fall back to
 * a humanized version of the code, so new/legacy values never render blank.
 */

/** `pending_verification` → `Pending verification`. */
function humanize(code: string): string {
  const spaced = code.replace(/[_-]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function resolveEnum(namespace: string, code?: string | null, fallback?: string): string {
  if (!code) {
    return fallback ?? "";
  }
  const candidates = [code, code.toLowerCase(), code.toUpperCase()];
  for (const candidate of candidates) {
    const value = i18n.t(`enums.${namespace}.${candidate}`, { defaultValue: "" });
    if (value) {
      return value;
    }
  }
  return fallback ?? humanize(code);
}

export function roleLabel(code?: string | null): string {
  return resolveEnum("role", code);
}

export function memberStatusLabel(code?: string | null): string {
  return resolveEnum("memberStatus", code);
}

export function verificationLabel(code?: string | null): string {
  return resolveEnum("verification", code);
}

export function attendanceLabel(code?: string | null): string {
  return resolveEnum("attendance", code);
}

export function joinRequestLabel(code?: string | null): string {
  return resolveEnum("joinRequest", code);
}

export function seatStatusLabel(code?: string | null): string {
  return resolveEnum("seatStatus", code);
}

export function docTypeLabel(code?: string | null): string {
  return resolveEnum("docType", code);
}

export function vehicleTypeLabel(code?: string | null): string {
  return resolveEnum("vehicleType", code);
}

export function visibilityLabel(code?: string | null): string {
  return resolveEnum("visibility", code);
}

/**
 * Global profile-field labels. The backend sends an `i18n_label_key` (e.g.
 * `profile.first_name`); resolve it against the `fields` namespace, humanizing
 * the trailing segment when no translation exists.
 */
export function fieldLabel(i18nLabelKey?: string | null, fallback?: string): string {
  if (!i18nLabelKey) {
    return fallback ?? "";
  }
  const value = i18n.t(`fields.${i18nLabelKey}`, { defaultValue: "" });
  if (value) {
    return value;
  }
  const segment = i18nLabelKey.split(".").pop() ?? i18nLabelKey;
  return fallback ?? humanize(segment);
}

/**
 * Localized country name from an ISO 3166-1 alpha-2 code, via `Intl.DisplayNames`.
 * Falls back to the server-provided name (Spanish) and then the raw code.
 */
export function countryName(code?: string | null, serverName?: string | null): string {
  if (!code) {
    return serverName ?? "";
  }
  const upper = code.toUpperCase();
  try {
    const display = new Intl.DisplayNames([i18n.language], { type: "region" });
    const name = display.of(upper);
    if (name && name !== upper) {
      return name;
    }
  } catch {
    // Intl.DisplayNames unavailable in this runtime — use the fallbacks below.
  }
  return serverName ?? upper;
}
