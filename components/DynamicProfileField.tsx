import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { typography } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { Sheet } from "./ui";
import { CountrySelector } from "./CountrySelector";
import i18n from "../i18n";
import type { RegistrationRequirement, ProfileFieldDataType } from "../types";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";
import { fieldLabel, profileFieldOptionLabel, shapeKeyLabel } from "../utils/labels";

/**
 * FARA-36 — single render contract for any field coming out of
 * `FieldRequirementResolver`. Switches the input by `data_type` so enums
 * become pickers, dates show a calendar-hinted input, structured fields
 * get one sub-input per shape key, etc.
 */

type DynamicValue = string | number | string[] | Record<string, string> | null | undefined;

interface DynamicProfileFieldProps {
  requirement: RegistrationRequirement;
  value: DynamicValue;
  onChange: (value: DynamicValue) => void;
  error?: string;
}


function isEnumWithOptions(req: RegistrationRequirement): boolean {
  return req.data_type === "enum" && Array.isArray(req.options) && req.options.length > 0;
}

export function DynamicProfileField({ requirement, value, onChange, error }: DynamicProfileFieldProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const dataType = (requirement.data_type ?? "string") as ProfileFieldDataType | string;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>
          {fieldLabel(requirement.label, requirement.custom_field_slug ?? undefined)}
          {requirement.is_required && <Text style={styles.required}> *</Text>}
        </Text>
        {requirement.is_pii && (
          <View style={styles.piiBadge}>
            <Ionicons name="lock-closed-outline" size={11} color={c.brand} />
            <Text style={styles.piiText}>{t("dynField.private")}</Text>
          </View>
        )}
      </View>

      {renderInput({ requirement, dataType, value, onChange, error: !!error })}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function renderInput(args: {
  requirement: RegistrationRequirement;
  dataType: ProfileFieldDataType | string;
  value: DynamicValue;
  onChange: (value: DynamicValue) => void;
  error: boolean;
}) {
  const { requirement, dataType, value, onChange, error } = args;

  if (dataType === "country" || requirement.field_key === "country_code") {
    return (
      <CountrySelector
        value={typeof value === "string" ? value : null}
        onChange={onChange}
        error={error}
      />
    );
  }

  if (isEnumWithOptions(requirement) || dataType === "select" || dataType === "radio") {
    return (
      <EnumPicker
        options={requirement.options ?? []}
        value={typeof value === "string" ? value : null}
        onChange={onChange}
        error={error}
        label={fieldLabel(requirement.label, requirement.custom_field_slug ?? undefined)}
        fieldKey={requirement.field_key}
      />
    );
  }

  if (dataType === "date") {
    return (
      <DatePickerField
        value={typeof value === "string" ? value : ""}
        onChange={onChange}
        error={error}
        validationRules={requirement.validation_rules ?? {}}
      />
    );
  }

  if (dataType === "phone") {
    return (
      <PlainTextInput
        value={typeof value === "string" ? value : ""}
        onChange={onChange}
        error={error}
        keyboardType="phone-pad"
        placeholder="+57 300 000 0000"
      />
    );
  }

  if (dataType === "number") {
    return (
      <PlainTextInput
        value={value == null ? "" : String(value)}
        onChange={onChange}
        error={error}
        keyboardType="numeric"
      />
    );
  }

  if (dataType === "textarea") {
    return (
      <PlainTextInput
        value={typeof value === "string" ? value : ""}
        onChange={onChange}
        error={error}
        multiline
      />
    );
  }

  if (dataType === "json") {
    const rules = requirement.validation_rules ?? {};
    if (rules.array_of) {
      return (
        <ArrayTagInput
          value={Array.isArray(value) ? (value as string[]) : []}
          onChange={onChange}
          error={error}
        />
      );
    }
    return (
      <StructuredInput
        validationRules={rules}
        value={value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, string>) : {}}
        onChange={onChange}
        error={error}
      />
    );
  }

  if (dataType === "identity_document") {
    return <IdentityDocumentPlaceholder />;
  }

  return (
    <PlainTextInput
      value={typeof value === "string" ? value : ""}
      onChange={onChange}
      error={error}
    />
  );
}

interface PlainTextProps {
  value: string;
  onChange: (value: string) => void;
  error: boolean;
  keyboardType?: "default" | "numeric" | "phone-pad" | "email-address";
  placeholder?: string;
  multiline?: boolean;
}

function PlainTextInput({ value, onChange, error, keyboardType, placeholder, multiline }: PlainTextProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <TextInput
      style={[styles.input, multiline && styles.multiline, error && styles.inputError]}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={c.textSecondary}
      keyboardType={keyboardType}
      multiline={multiline}
      autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"}
    />
  );
}

function getMonthNames(): string[] {
  return i18n.t("dynField.months", { returnObjects: true }) as unknown as string[];
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function daysInMonth(year: number, month1to12: number): number {
  return new Date(year, month1to12, 0).getDate();
}

interface DatePickerFieldProps {
  value: string;
  onChange: (value: string) => void;
  error: boolean;
  validationRules: Record<string, unknown>;
}

/**
 * JS-only date picker (no native module → no rebuild). Renders a tappable field
 * that opens a Modal with day / month / year columns and writes back YYYY-MM-DD.
 */
function DatePickerField({ value, onChange, error, validationRules }: DatePickerFieldProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const monthNames = getMonthNames();
  const now = new Date();
  const currentYear = now.getFullYear();
  // before_or_equal: today → birth-style date, only the past makes sense.
  const pastOnly = validationRules.before_or_equal === "today";
  const maxYear = pastOnly ? currentYear : currentYear + 10;
  const minYear = currentYear - 120;
  const years: number[] = [];
  for (let y = maxYear; y >= minYear; y--) years.push(y);

  const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const defaultYear = parsed ? Number(parsed[1]) : currentYear - 25;
  const defaultMonth = parsed ? Number(parsed[2]) : 1;
  const defaultDay = parsed ? Number(parsed[3]) : 1;
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(defaultYear);
  const [month, setMonth] = useState(defaultMonth);
  const [day, setDay] = useState(defaultDay);

  const maxDay = daysInMonth(year, month);
  const safeDay = Math.min(day, maxDay);
  const days: number[] = [];
  for (let d = 1; d <= maxDay; d++) days.push(d);

  const confirm = () => {
    onChange(`${year}-${pad2(month)}-${pad2(safeDay)}`);
    setOpen(false);
  };

  const handleOpen = () => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (m) {
      setYear(Number(m[1]));
      setMonth(Number(m[2]));
      setDay(Number(m[3]));
    }
    setOpen(true);
  };

  return (
    <>
      <TouchableOpacity
        onPress={handleOpen}
        activeOpacity={0.7}
        style={[styles.input, styles.iconInputRow, error && styles.inputError]}
      >
        <Ionicons name="calendar-outline" size={16} color={c.textSecondary} style={styles.icon} />
        <Text style={[styles.pickerValue, !value && styles.placeholder]}>
          {value || t("dynField.datePlaceholder")}
        </Text>
        <Ionicons name="chevron-down" size={16} color={c.textSecondary} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setOpen(false)} />
        <View style={styles.dateSheet}>
          <View style={styles.dateHeader}>
            <Text style={styles.dateTitle}>{t("dynField.selectDate")}</Text>
          </View>
          <View style={styles.wheelRow}>
            <WheelColumn
              label={t("dynField.day")}
              items={days.map((d) => ({ key: d, label: String(d) }))}
              selected={safeDay}
              onSelect={setDay}
            />
            <WheelColumn
              label={t("dynField.month")}
              items={monthNames.map((name, i) => ({ key: i + 1, label: name }))}
              selected={month}
              onSelect={setMonth}
            />
            <WheelColumn
              label={t("dynField.year")}
              items={years.map((y) => ({ key: y, label: String(y) }))}
              selected={year}
              onSelect={setYear}
            />
          </View>
          <View style={styles.dateActions}>
            <TouchableOpacity style={styles.dateConfirm} onPress={confirm}>
              <Text style={styles.dateConfirmText}>{t("dynField.done")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

interface WheelColumnProps {
  label: string;
  items: { key: number; label: string }[];
  selected: number;
  onSelect: (value: number) => void;
}

function WheelColumn({ label, items, selected, onSelect }: WheelColumnProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.wheelColumn}>
      <Text style={styles.wheelLabel}>{label}</Text>
      <ScrollView
        style={styles.wheelScroll}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {items.map((item) => {
          const isSelected = item.key === selected;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.wheelItem, isSelected && styles.wheelItemSelected]}
              onPress={() => onSelect(item.key)}
            >
              <Text style={[styles.wheelItemText, isSelected && styles.wheelItemTextSelected]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

interface ArrayTagInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  error: boolean;
}

/**
 * Editable list for json fields declared as `array_of: string`
 * (e.g. dietary_restrictions). Renders existing entries as removable chips
 * plus an input to append new ones.
 */
function ArrayTagInput({ value, onChange, error }: ArrayTagInputProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const [draft, setDraft] = useState("");

  const add = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (value.some((v) => v.toLowerCase() === trimmed.toLowerCase())) {
      setDraft("");
      return;
    }
    onChange([...value, trimmed]);
    setDraft("");
  };

  const remove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <View>
      {value.length > 0 && (
        <View style={styles.chipWrap}>
          {value.map((tag, index) => (
            <View key={`${tag}-${index}`} style={styles.chip}>
              <Text style={styles.chipText}>{tag}</Text>
              <TouchableOpacity onPress={() => remove(index)} hitSlop={6}>
                <Ionicons name="close" size={14} color={c.brand} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
      <View style={[styles.input, styles.iconInputRow, error && styles.inputError]}>
        <TextInput
          style={styles.iconInputText}
          value={draft}
          onChangeText={setDraft}
          placeholder={t("dynField.addAndPlus")}
          placeholderTextColor={c.textSecondary}
          onSubmitEditing={add}
          returnKeyType="done"
          blurOnSubmit={false}
        />
        <TouchableOpacity onPress={add} hitSlop={8}>
          <Ionicons name="add-circle" size={22} color={c.brand} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

interface EnumPickerProps {
  options: string[];
  value: string | null;
  onChange: (value: string) => void;
  error: boolean;
  label: string;
  /** Scopes the option labels: the same code can read differently per field. */
  fieldKey: string | null;
}

function EnumPicker({ options, value, onChange, error, label, fieldKey }: EnumPickerProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        activeOpacity={0.7}
        style={[styles.input, styles.iconInputRow, error && styles.inputError]}
      >
        <Text style={[styles.pickerValue, !value && styles.placeholder]}>
          {value ? profileFieldOptionLabel(fieldKey, value) : t("dynField.selectOption")}
        </Text>
        <Ionicons name="chevron-down" size={16} color={c.textSecondary} />
      </TouchableOpacity>

      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <View style={styles.optionList}>
          {options.map((option) => {
            const isSelected = option === value;
            return (
              <TouchableOpacity
                key={option}
                style={[styles.option, isSelected && styles.optionSelected]}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {profileFieldOptionLabel(fieldKey, option)}
                </Text>
                {isSelected && (
                  <Ionicons name="checkmark" size={18} color={c.brand} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

interface StructuredInputProps {
  validationRules: Record<string, unknown>;
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
  error: boolean;
}

function StructuredInput({ validationRules, value, onChange, error }: StructuredInputProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const shape = (validationRules.shape ?? {}) as Record<string, string>;
  const required = (validationRules.required_keys ?? []) as string[];
  const keys = Object.keys(shape);

  if (keys.length === 0) {
    return (
      <PlainTextInput
        value={JSON.stringify(value ?? {})}
        onChange={() => {
          /* generic JSON not editable inline; user fills via key inputs elsewhere */
        }}
        error={error}
      />
    );
  }

  return (
    <View style={styles.structured}>
      {keys.map((key) => (
        <View key={key} style={styles.structuredRow}>
          <Text style={styles.subLabel}>
            {shapeKeyLabel(key)}
            {required.includes(key) && <Text style={styles.required}> *</Text>}
          </Text>
          <TextInput
            style={[styles.input, error && styles.inputError]}
            value={value[key] ?? ""}
            onChangeText={(text) => onChange({ ...value, [key]: text })}
            placeholder={shapeKeyLabel(key)}
            placeholderTextColor={c.textSecondary}
            keyboardType={key.toLowerCase().includes("phone") ? "phone-pad" : "default"}
          />
        </View>
      ))}
    </View>
  );
}

function IdentityDocumentPlaceholder() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  return (
    <View style={styles.placeholderBox}>
      <Ionicons name="card-outline" size={18} color={c.textSecondary} />
      <Text style={styles.placeholderText}>{t("dynField.identityDocHint")}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  label: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  required: {
    color: c.dangerText,
  },
  piiBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: c.brandSubtleStrong,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  piiText: {
    fontSize: 10,
    color: c.brand,
    fontWeight: typography.weights.medium,
  },
  input: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  inputError: {
    borderColor: c.danger,
  },
  iconInputRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  icon: {
    marginRight: spacing.sm,
  },
  iconInputText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
    padding: 0,
  },
  pickerValue: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
  },
  placeholder: {
    color: c.textSecondary,
  },
  optionList: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
  },
  optionSelected: {
    backgroundColor: c.brandSubtle,
  },
  optionText: {
    fontSize: typography.sizes.base,
    color: c.textPrimary,
  },
  optionTextSelected: {
    color: c.brand,
    fontWeight: typography.weights.semibold,
  },
  structured: {
    gap: spacing.sm,
  },
  structuredRow: {
    gap: 4,
  },
  subLabel: {
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
    fontWeight: typography.weights.medium,
  },
  placeholderBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: c.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: c.border,
    borderStyle: "dashed",
  },
  placeholderText: {
    flex: 1,
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
  },
  error: {
    color: c.dangerText,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    marginTop: 4,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: c.brandSubtleStrong,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  chipText: {
    fontSize: typography.sizes.sm,
    color: c.brand,
    fontWeight: typography.weights.medium,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: c.scrim,
  },
  dateSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: c.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingBottom: spacing["3xl"],
  },
  dateHeader: {
    alignItems: "center",
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  dateTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: c.textPrimary,
  },
  wheelRow: {
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  wheelColumn: {
    flex: 1,
    alignItems: "center",
  },
  wheelLabel: {
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  wheelScroll: {
    height: 200,
    width: "100%",
  },
  wheelItem: {
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
  },
  wheelItemSelected: {
    backgroundColor: c.brandSubtleStrong,
  },
  wheelItemText: {
    fontSize: typography.sizes.base,
    color: c.textSecondary,
  },
  wheelItemTextSelected: {
    color: c.brand,
    fontWeight: typography.weights.bold,
  },
  dateActions: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  dateConfirm: {
    backgroundColor: c.brand,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  dateConfirmText: {
    color: c.onBrand,
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.semibold,
  },
});
