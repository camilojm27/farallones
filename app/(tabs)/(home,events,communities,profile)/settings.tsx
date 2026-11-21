import React, { useContext, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../../context/AuthContext";
import { ConfirmSheet, EmptyState, ListItem, ScreenHeader, SectionHeader, useToast } from "../../../components/ui";
import { SegmentedControl } from "../../../components/profile/SegmentedControl";
import { textStyles } from "../../../constants/typography";
import { spacing } from "../../../constants/spacing";
import { useLocale, LocalePreference } from "../../../hooks/useLocale";
import { useTheme } from "../../../hooks/useTheme";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { logout } from "../../../services/AuthService";
import type { ThemeMode, ThemeTokens } from "../../../theme";
import { useTabBarClearance } from "../../../hooks/useTabBarClearance";

/** FARA-72 — the AI diagnostics screen ships in dev builds and the judges' APK. */
const aiDiagnosticsEnabled = process.env.EXPO_PUBLIC_AI_DIAGNOSTICS === "true";

/**
 * Ajustes: appearance and language as segmented controls (they take effect at
 * once, so they need no sheet), the notifications link, and the account with
 * "Cerrar sesión" last, in the danger color, confirmed in a sheet. No Alba:
 * nothing here is the one thing to do.
 */
const Settings = () => {
  const { t } = useTranslation();
  const { user, setUser } = useContext(AuthContext);
  const { preference, setPreference } = useLocale();
  const { mode, setMode } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const toast = useToast();
  const tabBarClearance = useTabBarClearance();
  const [confirmLogout, setConfirmLogout] = useState(false);

  const modeOptions: { key: ThemeMode; label: string }[] = [
    { key: "system", label: t("settings.appearance.system") },
    { key: "light", label: t("settings.appearance.light") },
    { key: "dark", label: t("settings.appearance.dark") },
  ];
  const languageOptions: { key: LocalePreference; label: string }[] = [
    { key: "system", label: t("settings.language.system") },
    { key: "es", label: t("settings.language.es") },
    { key: "en", label: t("settings.language.en") },
  ];

  // The version people quote when they report a problem. The build number is
  // what the stores show; it is absent in development builds.
  const config = Constants.expoConfig;
  const build = config?.ios?.buildNumber ?? config?.android?.versionCode;
  const version = build ? `${config?.version ?? "—"} (${build})` : (config?.version ?? "—");

  const handleLogout = async () => {
    setConfirmLogout(false);
    try {
      await logout();
    } finally {
      setUser(null);
      router.replace("/login");
    }
  };

  const choose = async <T,>(apply: (value: T) => Promise<void>, value: T) => {
    try {
      await apply(value);
    } catch {
      toast.show(t("settings.saveError"));
    }
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScreenHeader back title={t("settings.title")} size="compact" />
        <EmptyState
          title={t("settings.emptyTitle")}
          message={t("settings.emptySubtitle")}
          actionLabel={t("settings.signIn")}
          onAction={() => router.replace("/login")}
          style={styles.section}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: tabBarClearance }}>
        <ScreenHeader back title={t("settings.title")} size="compact" />

        <View style={styles.section}>
          <SectionHeader title={t("settings.appearance.title")} style={styles.firstHeader} />
          <SegmentedControl
            options={modeOptions}
            value={mode}
            onChange={(next) => void choose(setMode, next)}
            accessibilityLabel={t("settings.appearance.title")}
          />
          <Text style={styles.hint}>{t("settings.appearance.systemHint")}</Text>

          <SectionHeader title={t("settings.language.title")} />
          <SegmentedControl
            options={languageOptions}
            value={preference}
            onChange={(next) => void choose(setPreference, next)}
            accessibilityLabel={t("settings.language.title")}
          />
          <Text style={styles.hint}>{t("settings.language.systemHint")}</Text>

          <SectionHeader title={t("notifications.settings.title")} />
          <ListItem
            leading="notifications-outline"
            title={t("settings.notificationsRow")}
            description={t("notifications.settings.rowHint")}
            divider
            onPress={() => router.push("/notification-settings")}
          />

          {(__DEV__ || aiDiagnosticsEnabled) && (
            <>
              <SectionHeader title={t("settings.about.title")} />
              {__DEV__ && (
                <ListItem
                  leading="color-palette-outline"
                  title={t("settings.about.designSystem")}
                  divider
                  onPress={() => router.push("/playground")}
                />
              )}
              <ListItem
                leading="construct-outline"
                title={t("settings.about.aiDiagnostics")}
                divider
                onPress={() => router.push("/ai-diagnostics")}
              />
            </>
          )}

          <SectionHeader title={t("profile.account")} />
          <ListItem
            leading="log-out-outline"
            title={t("profile.logout")}
            onPress={() => setConfirmLogout(true)}
            destructive
            trailing={null}
            divider
          />
          <Text style={styles.hint}>{t("profile.deleteHint")}</Text>

          <Text style={styles.version}>{t("settings.about.versionSentence", { version })}</Text>
        </View>
      </ScrollView>

      <ConfirmSheet
        visible={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title={t("profile.logoutTitle")}
        message={t("profile.logoutMessage")}
        confirmLabel={t("profile.logout")}
        confirmVariant="danger"
        onConfirm={() => void handleLogout()}
      />
    </SafeAreaView>
  );
};

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    section: {
      paddingHorizontal: spacing.screen,
    },
    firstHeader: {
      marginTop: 0,
    },
    hint: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
      marginTop: spacing.sm,
    },
    version: {
      ...textStyles.paragraphSmall,
      color: c.textMuted,
      marginTop: spacing["2xl"],
    },
  });

export default Settings;
