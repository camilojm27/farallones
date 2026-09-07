import AsyncStorage from "@react-native-async-storage/async-storage";
import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import es from "./locales/es.json";

export const SUPPORTED_LOCALES = ["es", "en"] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

/** Shown when neither a stored preference nor a supported device locale exists. */
export const DEFAULT_LOCALE: AppLocale = "es";

/** AsyncStorage key holding the explicit user override (absent = follow device). */
const STORAGE_KEY = "app.locale";

/** Narrow any BCP-47 / language tag down to a supported AppLocale, or null. */
export function normalizeLocale(value?: string | null): AppLocale | null {
  if (!value) {
    return null;
  }
  const base = value.toLowerCase().split("-")[0];
  return (SUPPORTED_LOCALES as readonly string[]).includes(base)
    ? (base as AppLocale)
    : null;
}

/** First supported device locale, falling back to the default. */
export function deviceLocale(): AppLocale {
  for (const locale of getLocales()) {
    const match = normalizeLocale(locale.languageCode);
    if (match) {
      return match;
    }
  }
  return DEFAULT_LOCALE;
}

/** The explicit override the user picked in Settings, if any. */
export async function getStoredLocale(): Promise<AppLocale | null> {
  try {
    return normalizeLocale(await AsyncStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

/**
 * Initialize i18next. Resolution order: stored override → device locale →
 * default. Returns the locale that was applied.
 */
export async function initI18n(): Promise<AppLocale> {
  const initial = (await getStoredLocale()) ?? deviceLocale();

  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources: {
        es: { translation: es },
        en: { translation: en },
      },
      lng: initial,
      fallbackLng: DEFAULT_LOCALE,
      interpolation: { escapeValue: false },
      returnNull: false,
    });
  } else {
    await i18n.changeLanguage(initial);
  }

  return initial;
}

/** Persist an explicit override and apply it immediately. */
export async function setAppLocale(locale: AppLocale): Promise<void> {
  await i18n.changeLanguage(locale);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Non-fatal: the in-memory change still applies for this session.
  }
}

/** Clear the override ("Sistema") and fall back to the device locale. */
export async function clearStoredLocale(): Promise<AppLocale> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  const next = deviceLocale();
  await i18n.changeLanguage(next);
  return next;
}

export default i18n;
