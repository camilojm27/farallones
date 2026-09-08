import React, { useContext, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { Sheet } from "../../components/ui";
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
    value: string
  ) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.7}
      onPress={() => setOpenSheet(sheet)}
    >
      <View style={styles.settingRow}>
        <View style={styles.settingRowLeft}>
          <Ionicons name={icon} size={22} color={tokens.brand} />
          <Text style={styles.settingRowLabel}>{label}</Text>
        </View>
        <View style={styles.settingRowRight}>
          <Text style={styles.settingRowValue}>{value}</Text>
          <Ionicons name="chevron-forward" size={18} color={tokens.textSecondary} />
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderSheet = <T extends string>(
    sheet: SheetName,
    title: string,
    options: Option<T>[],
    selected: T,
    onSelect: (key: T) => Promise<void>
  ) => (
    <Sheet visible={openSheet === sheet} onClose={() => setOpenSheet(null)} title={title}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.key}
          style={styles.optionRow}
          activeOpacity={0.7}
          onPress={async () => {
            await onSelect(option.key);
            setOpenSheet(null);
          }}
        >
          <View style={styles.optionTextWrap}>
            <Text style={styles.optionLabel}>{option.label}</Text>
            {option.hint ? <Text style={styles.optionHint}>{option.hint}</Text> : null}
          </View>
          {option.key === selected ? (
            <Ionicons name="checkmark" size={22} color={tokens.brand} />
          ) : null}
        </TouchableOpacity>
      ))}
    </Sheet>
  );

  if (!user) {
    return (
      <View style={styles.emptyState}>
        <Ionicons name="person-outline" size={64} color={tokens.textSecondary} />
        <Text style={styles.emptyStateTitle}>{t("settings.emptyTitle")}</Text>
        <Text style={styles.emptyStateSubtitle}>{t("settings.emptySubtitle")}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.contentContainer, { paddingBottom: tabBarClearance }]}
    >
      <View style={styles.header}>
        <Text style={styles.heading}>{t("settings.title")}</Text>
        <Text style={styles.subtitle}>{t("settings.subtitle")}</Text>
      </View>

      <View style={styles.card}>
        {profileFields.map(({ label, value }, index) => (
          <View
            key={label}
            style={[
              styles.fieldRow,
              index === profileFields.length - 1 && styles.lastFieldRow,
            ]}
          >
            <Text style={styles.fieldLabel}>{label}</Text>
            <Text style={styles.fieldValue}>{value ?? "—"}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionLabel}>{t("settings.language.title")}</Text>
      {renderRow(
        "language",
        "language-outline",
        t("settings.language.title"),
        labelFor(languageOptions, preference)
      )}

      <Text style={styles.sectionLabel}>{t("settings.appearance.title")}</Text>
      {renderRow(
        "palette",
        "color-palette-outline",
        t("settings.appearance.theme"),
        labelFor(paletteOptions, palette)
      )}
      <View style={styles.rowSpacer} />
      {renderRow(
        "mode",
        "contrast-outline",
        t("settings.appearance.mode"),
        labelFor(modeOptions, mode)
      )}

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
  );
};

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    contentContainer: {
      padding: 24,
    },
    header: {
      marginBottom: 24,
      marginTop: 40,
    },
    heading: {
      fontSize: 28,
      fontWeight: "bold",
      color: c.brand,
      letterSpacing: -0.5,
    },
    subtitle: {
      fontSize: 16,
      color: c.textSecondary,
      marginTop: 4,
    },
    card: {
      backgroundColor: c.surface,
      borderRadius: 20,
      paddingVertical: 16,
      paddingHorizontal: 20,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.05,
      shadowRadius: 10,
      elevation: 3,
      borderWidth: 1,
      borderColor: c.border,
    },
    fieldRow: {
      paddingVertical: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    lastFieldRow: {
      borderBottomWidth: 0,
      paddingBottom: 4,
    },
    fieldLabel: {
      fontSize: 12,
      color: c.textSecondary,
      marginBottom: 6,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      fontWeight: "600",
    },
    fieldValue: {
      fontSize: 16,
      color: c.textPrimary,
      fontWeight: "600",
    },
    sectionLabel: {
      fontSize: 12,
      color: c.textSecondary,
      marginTop: 28,
      marginBottom: 12,
      marginLeft: 4,
      textTransform: "uppercase",
      letterSpacing: 0.5,
      fontWeight: "600",
    },
    rowSpacer: {
      height: 12,
    },
    settingRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 6,
    },
    settingRowLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    settingRowLabel: {
      fontSize: 16,
      color: c.textPrimary,
      fontWeight: "600",
    },
    settingRowRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    settingRowValue: {
      fontSize: 15,
      color: c.textSecondary,
    },
    optionRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 16,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    optionTextWrap: {
      flex: 1,
    },
    optionLabel: {
      fontSize: 16,
      color: c.textPrimary,
      fontWeight: "600",
    },
    optionHint: {
      fontSize: 13,
      color: c.textSecondary,
      marginTop: 2,
    },
    emptyState: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 32,
      backgroundColor: c.background,
    },
    emptyStateTitle: {
      fontSize: 22,
      fontWeight: "bold",
      color: c.textPrimary,
      marginTop: 16,
      marginBottom: 8,
      textAlign: "center",
    },
    emptyStateSubtitle: {
      fontSize: 16,
      color: c.textSecondary,
      textAlign: "center",
      lineHeight: 24,
    },
  });

export default Settings;
