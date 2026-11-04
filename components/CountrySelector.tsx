import { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { textStyles } from "../constants/typography";
import { radii } from "../constants/radii";
import { spacing } from "../constants/spacing";
import { flagEmoji, findCountry } from "../constants/countries";
import { useCountries } from "../hooks/useCountries";
import { countryName } from "../utils/labels";
import type { Country } from "../types";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";

interface CountrySelectorProps {
  /** Selected ISO-2 code. */
  value?: string | null;
  onChange: (code: string) => void;
  error?: boolean;
  placeholder?: string;
}

/**
 * FARA-45 — reusable country picker. Shows the flag + Spanish name and opens a
 * searchable list. Returns the ISO-2 code. Flags are emoji derived from the
 * code (no image assets).
 */
export function CountrySelector({ value, onChange, error, placeholder }: CountrySelectorProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t, i18n } = useTranslation();
  const { data: countries = [] } = useCountries();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = useMemo(
    () => countries.find((c) => c.code === value?.toUpperCase()) ?? findCountry(value),
    [countries, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        countryName(c.code, c.name).toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dial_code.includes(q),
    );
    // i18n.language drives the localized name used for matching.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countries, query, i18n.language]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const select = (country: Country) => {
    onChange(country.code);
    close();
  };

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        activeOpacity={0.7}
        style={[styles.field, error && styles.fieldError]}
      >
        {selected ? (
          <Text style={styles.fieldValue}>
            {flagEmoji(selected.code)}  {countryName(selected.code, selected.name)}
          </Text>
        ) : (
          <Text style={styles.placeholder}>{placeholder ?? t("country.select")}</Text>
        )}
        <Ionicons name="chevron-down" size={18} color={c.textPrimary} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={close} />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.handle} />
            <Text style={styles.title}>{t("country.select")}</Text>
          </View>

          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={c.textPrimary} />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder={t("country.search")}
              placeholderTextColor={c.inputPlaceholder}
              autoCorrect={false}
              autoCapitalize="none"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
                <Ionicons name="close-circle" size={16} color={c.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            style={styles.list}
            initialNumToRender={20}
            ListEmptyComponent={
              <Text style={styles.empty}>{t("country.empty")}</Text>
            }
            renderItem={({ item }) => {
              const isSelected = item.code === value?.toUpperCase();
              return (
                <TouchableOpacity
                  style={[styles.row, isSelected && styles.rowSelected]}
                  onPress={() => select(item)}
                >
                  <Text style={styles.flag}>{flagEmoji(item.code)}</Text>
                  <Text style={styles.name}>{countryName(item.code, item.name)}</Text>
                  <Text style={styles.dial}>{item.dial_code}</Text>
                  {isSelected && (
                    <Ionicons name="checkmark" size={20} color={c.brand} />
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>
    </>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  field: {
    minHeight: 48,
    backgroundColor: c.inputBackground,
    borderWidth: 2,
    borderColor: c.inputBorder,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fieldError: {
    borderColor: c.dangerText,
  },
  fieldValue: {
    ...textStyles.paragraphMedium,
    color: c.textPrimary,
  },
  placeholder: {
    ...textStyles.paragraphMedium,
    color: c.inputPlaceholder,
  },
  overlay: {
    flex: 1,
    backgroundColor: c.scrim,
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: "80%",
    backgroundColor: c.surface,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },
  handle: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: c.borderStrong,
    marginBottom: spacing.lg,
  },
  title: {
    ...textStyles.headingXSmall,
    color: c.textPrimary,
  },
  // Base's search field: a gray pill with a leading glyph.
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginHorizontal: spacing.xl,
    marginVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    minHeight: 48,
    backgroundColor: c.inputBackground,
    borderRadius: radii.pill,
  },
  searchInput: {
    ...textStyles.paragraphMedium,
    lineHeight: undefined,
    flex: 1,
    color: c.textPrimary,
    padding: 0,
  },
  list: {
    flex: 1,
    paddingHorizontal: spacing.xl,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
  },
  rowSelected: {},
  flag: {
    fontSize: 22,
  },
  name: {
    ...textStyles.labelMedium,
    flex: 1,
    color: c.textPrimary,
  },
  dial: {
    ...textStyles.paragraphSmall,
    color: c.textSecondary,
  },
  empty: {
    ...textStyles.paragraphMedium,
    textAlign: "center",
    color: c.textSecondary,
    paddingVertical: spacing.xl,
  },
});
