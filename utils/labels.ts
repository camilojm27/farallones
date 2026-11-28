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

export function difficultyLabel(code?: string | null): string {
  return resolveEnum("difficulty", code);
}

export function visibilityLabel(code?: string | null): string {
  return resolveEnum("visibility", code);
}

/**
 * Global profile-field labels. The backend sends the translation key itself
 * (`profile.fields.gender.label`), so it resolves directly against the
 * catalog. A field the catalog does not know yet — a community's own custom
 * field, or one added server-side before the app ships its label — falls back
 * to a humanized key rather than rendering blank or leaking the raw key.
 */
export function fieldLabel(i18nLabelKey?: string | null, fallback?: string): string {
  if (!i18nLabelKey) {
    return fallback ?? "";
  }

  const value = i18n.t(i18nLabelKey, { defaultValue: "" });

  if (value) {
    return value;
  }

  if (fallback) {
    return fallback;
  }

  const segment =
    i18nLabelKey
      .replace(/^profile\.fields\./, "")
      .replace(/\.label$/, "")
      .split(".")
      .pop() ?? i18nLabelKey;

  return humanize(segment);
}

/** Sub-key of a structured field value, such as emergency contact's `phone`. */
export function shapeKeyLabel(key?: string | null): string {
  return resolveEnum("shapeKeys", key);
}

/**
 * A stored value of a dynamic enum field (`male`, `prefer_not_say`, `O+`).
 * Keyed by its field, since the same code can read differently from one field
 * to another. Codes that are already legible, such as blood types, have no
 * entry and fall through unchanged.
 */
export function profileFieldOptionLabel(
  fieldKey?: string | null,
  option?: string | null,
): string {
  if (!option) {
    return "";
  }

  if (fieldKey) {
    const value = i18n.t(`enums.profileFields.${fieldKey}.${option}`, { defaultValue: "" });

    if (value) {
      return value;
    }
  }

  return humanize(option);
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
