import i18n from "../i18n";

const LOCALE_TAGS: Record<string, string> = {
  es: "es-ES",
  en: "en-US",
};

function activeTag(): string {
  return LOCALE_TAGS[i18n.language] ?? LOCALE_TAGS.es;
}

const DEFAULT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "long",
  day: "numeric",
};

/** Locale-aware date formatting. Replaces hardcoded `toLocaleDateString("es-ES")`. */
export function formatDate(
  value?: string | null,
  options: Intl.DateTimeFormatOptions = DEFAULT_DATE_OPTIONS
): string {
  if (!value) {
    return "—";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleDateString(activeTag(), options);
}

/** Locale-aware date + time formatting. */
export function formatDateTime(
  value?: string | null,
  options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }
): string {
  if (!value) {
    return "—";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString(activeTag(), options);
}
