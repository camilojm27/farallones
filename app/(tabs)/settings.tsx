import React, { useContext, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { Divider, ListItem, ScreenHeader, SectionHeader, Sheet } from "../../components/ui";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useLocale, LocalePreference } from "../../hooks/useLocale";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { formatDate } from "../../utils/formatDate";
import type { PaletteName, ThemeMode, ThemeTokens } from "../../theme";
import { useTabBarClearance } from "../../hooks/useTabBarClearance";

type SheetName = "language" | "palette" | "mode";

type Option<T extends string> = { key: T; label: string; hint?: string };

const Settings = () => {
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const { preference, setPreference } = useLocale();
  const { tokens, palette, mode, setPalette, setMode } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const [openSheet, setOpenSheet] = useState<SheetName | null>(null);

  const profileFields = useMemo(
    () => [
      { label: t("settings.fields.first_name"), value: user?.first_name },
      { label: t("settings.fields.last_name"), value: user?.last_name },
      { label: t("settings.fields.username"), value: user?.username },
      { label: t("settings.fields.email"), value: user?.email },
      { label: t("settings.fields.phone_number"), value: user?.phone_number },
      { label: t("settings.fields.created_at"), value: formatDate(user?.created_at) },
      { label: t("settings.fields.updated_at"), value: formatDate(user?.updated_at) },
    ],
    [user, t]
  );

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

  const labelFor = <T extends string>(options: Option<T>[], selected: T) =>
    options.find((option) => option.key === selected)?.label ?? "";

  const renderRow = (
    sheet: SheetName,
    icon: React.ComponentProps<typeof Ionicons>["name"],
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
            <Ionicons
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
        <Ionicons name="person-outline" size={40} color={tokens.textPrimary} />
        <Text style={styles.emptyStateTitle}>{t("settings.emptyTitle")}</Text>
        <Text style={styles.emptyStateSubtitle}>{t("settings.emptySubtitle")}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: tabBarClearance }}>
        <ScreenHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />

        <View style={styles.section}>
          {profileFields.map(({ label, value }, index) => (
            <ListItem
              key={label}
              title={label}
              description={value ?? "—"}
              divider={index < profileFields.length - 1}
              style={styles.fieldRow}
            />
          ))}
        </View>

        <Divider variant="thick" style={styles.band} />

        <View style={styles.section}>
          <SectionHeader title={t("settings.language.title")} style={styles.sectionHeader} />
          {renderRow(
            "language",
            "language-outline",
            t("settings.language.title"),
            labelFor(languageOptions, preference),
            false
          )}
        </View>

        <Divider variant="thick" style={styles.band} />

        <View style={styles.section}>
          <SectionHeader title={t("settings.appearance.title")} style={styles.sectionHeader} />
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
            labelFor(modeOptions, mode),
            false
          )}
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
    fieldRow: {
      minHeight: 56,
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
