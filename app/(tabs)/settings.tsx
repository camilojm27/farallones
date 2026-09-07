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
import { COLORS } from "../../constants/Colors";
import { Ionicons } from "@expo/vector-icons";
import { Sheet } from "../../components/ui";
import { useLocale, LocalePreference } from "../../hooks/useLocale";
import { formatDate } from "../../utils/formatDate";

const Settings = () => {
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const { preference, setPreference } = useLocale();
  const [languageSheetOpen, setLanguageSheetOpen] = useState(false);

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

  const languageOptions: { key: LocalePreference; label: string; hint?: string }[] = [
    { key: "system", label: t("settings.language.system"), hint: t("settings.language.systemHint") },
    { key: "es", label: t("settings.language.es") },
    { key: "en", label: t("settings.language.en") },
  ];

  const currentLanguageLabel =
    languageOptions.find((option) => option.key === preference)?.label ??
    t("settings.language.system");

  if (!user) {
    return (
      <View style={styles.emptyState}>
        <Ionicons name="person-outline" size={64} color={COLORS.gray} />
        <Text style={styles.emptyStateTitle}>{t("settings.emptyTitle")}</Text>
        <Text style={styles.emptyStateSubtitle}>{t("settings.emptySubtitle")}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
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
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.7}
        onPress={() => setLanguageSheetOpen(true)}
      >
        <View style={styles.languageRow}>
          <View style={styles.languageRowLeft}>
            <Ionicons name="language-outline" size={22} color={COLORS.primary} />
            <Text style={styles.languageRowLabel}>{t("settings.language.title")}</Text>
          </View>
          <View style={styles.languageRowRight}>
            <Text style={styles.languageRowValue}>{currentLanguageLabel}</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.gray} />
          </View>
        </View>
      </TouchableOpacity>

      <Sheet
        visible={languageSheetOpen}
        onClose={() => setLanguageSheetOpen(false)}
        title={t("settings.language.title")}
      >
        {languageOptions.map((option) => {
          const selected = option.key === preference;
          return (
            <TouchableOpacity
              key={option.key}
              style={styles.optionRow}
              activeOpacity={0.7}
              onPress={async () => {
                await setPreference(option.key);
                setLanguageSheetOpen(false);
              }}
            >
              <View style={styles.optionTextWrap}>
                <Text style={styles.optionLabel}>{option.label}</Text>
                {option.hint ? (
                  <Text style={styles.optionHint}>{option.hint}</Text>
                ) : null}
              </View>
              {selected ? (
                <Ionicons name="checkmark" size={22} color={COLORS.primary} />
              ) : null}
            </TouchableOpacity>
          );
        })}
      </Sheet>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 100, // Safe area for floating bottom bar
  },
  header: {
    marginBottom: 24,
    marginTop: 40,
  },
  heading: {
    fontSize: 28,
    fontWeight: "bold",
    color: COLORS.primary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.gray,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 20,
    shadowColor: COLORS.text,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  fieldRow: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.lightGray,
  },
  lastFieldRow: {
    borderBottomWidth: 0,
    paddingBottom: 4,
  },
  fieldLabel: {
    fontSize: 12,
    color: COLORS.gray,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    fontWeight: "600",
  },
  fieldValue: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: "600",
  },
  sectionLabel: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 28,
    marginBottom: 12,
    marginLeft: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    fontWeight: "600",
  },
  languageRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  languageRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  languageRowLabel: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: "600",
  },
  languageRowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  languageRowValue: {
    fontSize: 15,
    color: COLORS.gray,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.lightGray,
  },
  optionTextWrap: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 16,
    color: COLORS.text,
    fontWeight: "600",
  },
  optionHint: {
    fontSize: 13,
    color: COLORS.gray,
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    backgroundColor: COLORS.background,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: COLORS.text,
    marginTop: 16,
    marginBottom: 8,
    textAlign: "center",
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: COLORS.gray,
    textAlign: "center",
    lineHeight: 24,
  },
});

export default Settings;
