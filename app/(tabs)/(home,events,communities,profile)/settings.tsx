import React, { useContext, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import Constants from "expo-constants";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../../context/AuthContext";
import { Icon, type IconName } from "../../../components/ui/Icon";
import { Divider, ListItem, ScreenHeader, SectionHeader, Sheet } from "../../../components/ui";
import { textStyles } from "../../../constants/typography";
import { spacing } from "../../../constants/spacing";
import { useLocale, LocalePreference } from "../../../hooks/useLocale";
import { useTheme } from "../../../hooks/useTheme";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { logout } from "../../../services/AuthService";
import type { PaletteName, ThemeMode, ThemeTokens } from "../../../theme";
import { useTabBarClearance } from "../../../hooks/useTabBarClearance";

type SheetName = "language" | "palette" | "mode";

type Option<T extends string> = { key: T; label: string; hint?: string };

const Settings = () => {
  const { t } = useTranslation();
  const { user, setUser } = useContext(AuthContext);
  const { preference, setPreference } = useLocale();
  const { tokens, palette, mode, setPalette, setMode } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const [openSheet, setOpenSheet] = useState<SheetName | null>(null);

  const languageOptions: Option<LocalePreference>[] = [
    { key: "system", label: t("settings.language.system"), hint: t("settings.language.systemHint") },
    { key: "es", label: t("settings.language.es") },
    { key: "en", label: t("settings.language.en") },
  ];

  const paletteOptions: Option<PaletteName>[] = [
    {
      key: "aventura",
      label: t("settings.appearance.aventura"),
      hint: t("settings.appearance.aventuraHint"),
    },
    {
      key: "sobrio",
      label: t("settings.appearance.sobrio"),
      hint: t("settings.appearance.sobrioHint"),
    },
  ];

  const modeOptions: Option<ThemeMode>[] = [
    {
      key: "system",
      label: t("settings.appearance.system"),
      hint: t("settings.appearance.systemHint"),
    },
    { key: "light", label: t("settings.appearance.light") },
    { key: "dark", label: t("settings.appearance.dark") },
  ];

  // The version people quote when they report a problem. The build number is
  // what the stores show; it is absent in development builds.
  const config = Constants.expoConfig;
  const build = config?.ios?.buildNumber ?? config?.android?.versionCode;
  const version = build ? `${config?.version ?? "—"} (${build})` : (config?.version ?? "—");

  const handleLogout = () => {
    Alert.alert(t("profile.logoutTitle"), t("profile.logoutMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("profile.logoutTitle"),
        style: "destructive",
        onPress: async () => {
          await logout();
          setUser(null);
          router.replace("/login");
        },
      },
    ]);
  };

  const labelFor = <T extends string>(options: Option<T>[], selected: T) =>
    options.find((option) => option.key === selected)?.label ?? "";

  const renderRow = (
    sheet: SheetName,
    icon: IconName,
    label: string,
    value: string,
    divider = true
  ) => (
    <ListItem
      leading={icon}
      title={label}
      description={value}
      divider={divider}
      onPress={() => setOpenSheet(sheet)}
    />
  );

  const renderSheet = <T extends string>(
    sheet: SheetName,
    title: string,
    options: Option<T>[],
    selected: T,
    onSelect: (key: T) => Promise<void>
  ) => (
    <Sheet visible={openSheet === sheet} onClose={() => setOpenSheet(null)} title={title}>
      {options.map((option, index) => (
        <ListItem
          key={option.key}
          title={option.label}
          description={option.hint}
          divider={index < options.length - 1}
          trailing={
            <Icon
              name={option.key === selected ? "radio-button-on" : "radio-button-off"}
              size={22}
              color={option.key === selected ? tokens.brand : tokens.borderStrong}
            />
          }
          onPress={async () => {
            await onSelect(option.key);
            setOpenSheet(null);
          }}
        />
      ))}
    </Sheet>
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.emptyState}>
        <Icon name="person-outline" size={40} color={tokens.textPrimary} />
        <Text style={styles.emptyStateTitle}>{t("settings.emptyTitle")}</Text>
        <Text style={styles.emptyStateSubtitle}>{t("settings.emptySubtitle")}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: tabBarClearance }}>
        <ScreenHeader back title={t("settings.title")} size="compact" style={styles.section} />

        <View style={styles.section}>
          <SectionHeader title={t("settings.preferences")} style={styles.sectionHeader} />
          {renderRow(
            "language",
            "language-outline",
            t("settings.language.title"),
            labelFor(languageOptions, preference)
          )}
          {renderRow(
            "palette",
            "color-palette-outline",
            t("settings.appearance.theme"),
            labelFor(paletteOptions, palette)
          )}
          {renderRow(
            "mode",
            "contrast-outline",
            t("settings.appearance.mode"),
            labelFor(modeOptions, mode)
          )}
          <ListItem
            leading="notifications-outline"
            title={t("notifications.settings.title")}
            description={t("notifications.settings.rowHint")}
            onPress={() => router.push("/notification-settings")}
          />
        </View>

        <Divider variant="thick" style={styles.band} />

        <View style={styles.section}>
          <SectionHeader title={t("profile.account")} style={styles.sectionHeader} />
          <ListItem leading="log-out-outline" title={t("profile.logout")} onPress={handleLogout} destructive />
          <Text style={styles.hint}>{t("profile.deleteHint")}</Text>
        </View>

        <Divider variant="thick" style={styles.band} />

        <View style={styles.section}>
          <SectionHeader title={t("settings.about.title")} style={styles.sectionHeader} />
          <ListItem leading="information-circle-outline" title={t("settings.about.version")} description={version} />
          {__DEV__ && (
            <ListItem
              leading="color-palette-outline"
              title={t("settings.about.designSystem")}
              onPress={() => router.push("/playground")}
            />
          )}
          <Text style={styles.hint}>{t("settings.about.madeIn")}</Text>
        </View>

        {renderSheet(
          "language",
          t("settings.language.title"),
          languageOptions,
          preference,
          setPreference
        )}
        {renderSheet(
          "palette",
          t("settings.appearance.theme"),
          paletteOptions,
          palette,
          setPalette
        )}
        {renderSheet("mode", t("settings.appearance.mode"), modeOptions, mode, setMode)}
      </ScrollView>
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
    sectionHeader: {
      marginTop: spacing.lg,
    },
    // Base separates unrelated groups with a full-bleed gray band.
    band: {
      marginTop: spacing.sm,
    },
    hint: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
      marginTop: spacing.sm,
    },
    emptyState: {
      flex: 1,
      alignItems: "flex-start",
      justifyContent: "center",
      paddingHorizontal: spacing.xl,
      gap: spacing.sm,
      backgroundColor: c.background,
    },
    emptyStateTitle: {
      ...textStyles.headingSmall,
      color: c.textPrimary,
      marginTop: spacing.sm,
    },
    emptyStateSubtitle: {
      ...textStyles.paragraphMedium,
      color: c.textSecondary,
    },
  });

export default Settings;
