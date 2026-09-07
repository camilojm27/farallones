import { useCallback, useContext, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { AuthContext } from "../context/AuthContext";
import {
  AppLocale,
  clearStoredLocale,
  getStoredLocale,
  setAppLocale,
} from "../i18n";
import { updateUser } from "../services/AuthService";

export type LocalePreference = "system" | AppLocale;

/**
 * Reads and updates the app language. `preference` is what the user picked in
 * Settings (`system` = follow the device); `locale` is the effective language
 * i18next is currently rendering in. Changing it persists locally and syncs the
 * choice to the backend (`PUT /user`) best-effort.
 */
export function useLocale() {
  const { i18n } = useTranslation();
  const { user, setUser } = useContext(AuthContext);
  const [preference, setPreference] = useState<LocalePreference>("system");

  useEffect(() => {
    let active = true;
    getStoredLocale().then((stored) => {
      if (active) {
        setPreference(stored ?? "system");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const changePreference = useCallback(
    async (next: LocalePreference) => {
      if (next === "system") {
        await clearStoredLocale();
      } else {
        await setAppLocale(next);
      }
      setPreference(next);

      // `system` clears the backend preference (null = follow device).
      const backendLocale = next === "system" ? null : next;
      setUser((prev) => (prev ? { ...prev, locale: backendLocale } : prev));
      if (user) {
        try {
          await updateUser({ ...user, locale: backendLocale });
        } catch {
          // Offline / unauth — the local change still applies.
        }
      }
    },
    [setUser, user]
  );

  return {
    locale: i18n.language as AppLocale,
    preference,
    setPreference: changePreference,
  };
}
