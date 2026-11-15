import { useRef, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Pressable, StyleSheet, ScrollView } from "react-native";
import { Icon } from "./ui/Icon";
import { useTranslation } from "react-i18next";
import { textStyles } from "../constants/typography";
import { radii } from "../constants/radii";
import { spacing } from "../constants/spacing";
import { Button, Sheet } from "./ui";
import { ChoiceChips } from "./profile/FormBits";
import { CountrySelector } from "./CountrySelector";
import i18n from "../i18n";
import type { RegistrationRequirement, ProfileFieldDataType } from "../types";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";
import { fieldLabel, profileFieldOptionLabel, shapeKeyLabel } from "../utils/labels";
import { formatProfileDate } from "../utils/profile";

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
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const dataType = (requirement.data_type ?? "string") as ProfileFieldDataType | string;
  const label = fieldLabel(requirement.label, requirement.custom_field_slug ?? undefined);

  return (
    <View style={styles.container}>
      {/* A sheet that already names the field passes an empty label. */}
      {!!label && (
        <View style={styles.labelRow}>
          <Text style={styles.label}>
            {label}
            {requirement.is_required && <Text style={styles.required}> *</Text>}
          </Text>
          {requirement.is_pii && <Text style={styles.piiText}>{t("dynField.private")}</Text>}
        </View>
      )}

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
        label={fieldLabel(requirement.label, requirement.custom_field_slug ?? undefined) || i18n.t("dynField.selectOption")}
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
      placeholderTextColor={c.inputPlaceholder}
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

const WHEEL_ITEM_HEIGHT = 40;

interface DatePickerFieldProps {
  value: string;
  onChange: (value: string) => void;
  error: boolean;
  validationRules: Record<string, unknown>;
}

/**
 * A date is chosen by tapping a block, never typed (guide, section 7): the
 * block shows the day in the person's language ("1 de enero de 1990") and
 * opens a sheet with day, month and year wheels, like "Crear salida" does.
 * It writes back YYYY-MM-DD.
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

  const parsed = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(parsed ? Number(parsed[1]) : currentYear - 25);
  const [month, setMonth] = useState(parsed ? Number(parsed[2]) : 1);
  const [day, setDay] = useState(parsed ? Number(parsed[3]) : 1);

  const maxDay = daysInMonth(year, month);
  const safeDay = Math.min(day, maxDay);
  const days: number[] = [];
  for (let d = 1; d <= maxDay; d++) days.push(d);

  const confirm = () => {
    onChange(`${year}-${pad2(month)}-${pad2(safeDay)}`);
    setOpen(false);
  };

  const handleOpen = () => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (m) {
      setYear(Number(m[1]));
      setMonth(Number(m[2]));
      setDay(Number(m[3]));
    }
    setOpen(true);
  };

  const shown = parsed ? formatProfileDate(value) : null;

  return (
    <>
      <Pressable
        onPress={handleOpen}
        accessibilityRole="button"
        accessibilityLabel={shown ?? t("dynField.chooseDate")}
        accessibilityHint={t("dynField.selectDate")}
        style={({ pressed }) => [styles.dateBlock, error && styles.dateBlockError, pressed && styles.pressed]}
      >
        <Icon name="calendar-outline" size={20} color={c.textPrimary} />
        <Text style={[styles.dateValue, !shown && styles.dateValueEmpty]}>{shown ?? t("dynField.chooseDate")}</Text>
        <Icon name="chevron-down" size={18} color={c.textPrimary} />
      </Pressable>

      <Sheet visible={open} onClose={() => setOpen(false)} title={t("dynField.selectDate")}>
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
        <Button title={t("dynField.done")} variant="inverse" onPress={confirm} style={styles.dateConfirm} />
      </Sheet>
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
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // Open on the chosen value, with one row of context above it.
  const showSelected = () => {
    const index = Math.max(items.findIndex((item) => item.key === selected), 0);
    scroll.current?.scrollTo({ y: Math.max(index - 1, 0) * WHEEL_ITEM_HEIGHT, animated: false });
  };
  return (
    <View style={styles.wheelColumn}>
      <Text style={styles.wheelLabel}>{label}</Text>
      <ScrollView
        ref={scroll}
        onLayout={showSelected}
        style={styles.wheelScroll}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {items.map((item) => {
          const isSelected = item.key === selected;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${item.label}`}
              accessibilityState={{ selected: isSelected }}
              style={[styles.wheelItem, isSelected && styles.wheelItemSelected]}
              onPress={() => onSelect(item.key)}
            >
              <Text style={[styles.wheelItemText, isSelected && styles.wheelItemTextSelected]}>
                {item.label}
              </Text>
            </Pressable>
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
              <TouchableOpacity
                onPress={() => remove(index)}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={t("dynField.removeTag", { tag })}
              >
                <Icon name="close" size={14} color={c.textPrimary} />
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
          placeholderTextColor={c.inputPlaceholder}
          onSubmitEditing={add}
          returnKeyType="done"
          blurOnSubmit={false}
        />
        <TouchableOpacity onPress={add} hitSlop={12} accessibilityRole="button" accessibilityLabel={t("dynField.addTag")}>
          <Icon name="add-circle" size={24} color={c.brandStrong} />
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

/** Up to this many options show as chips; more open a sheet. */
const MAX_CHIP_OPTIONS = 5;

function EnumPicker({ options, value, onChange, error, label, fieldKey }: EnumPickerProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  if (options.length >= 2 && options.length <= MAX_CHIP_OPTIONS) {
    return (
      <ChoiceChips
        label={label}
        options={options.map((option) => ({ key: option, label: profileFieldOptionLabel(fieldKey, option) }))}
        value={value}
        onChange={onChange}
      />
    );
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? profileFieldOptionLabel(fieldKey, value) : t("dynField.selectOption")}`}
        style={({ pressed }) => [styles.input, styles.iconInputRow, error && styles.inputError, pressed && styles.pressed]}
      >
        <Text style={[styles.pickerValue, !value && styles.placeholder]}>
          {value ? profileFieldOptionLabel(fieldKey, value) : t("dynField.selectOption")}
        </Text>
        <Icon name="chevron-down" size={18} color={c.textPrimary} />
      </Pressable>

      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <View style={styles.optionList}>
          {options.map((option) => {
            const isSelected = option === value;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                <Text style={styles.optionText}>{profileFieldOptionLabel(fieldKey, option)}</Text>
                {isSelected && <Icon name="checkmark" size={20} color={c.brandStrong} />}
              </Pressable>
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
            placeholderTextColor={c.inputPlaceholder}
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
      <Icon name="card-outline" size={20} color={c.textPrimary} />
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
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  label: {
    ...textStyles.labelSmall,
    color: c.textPrimary,
    flexShrink: 1,
  },
  required: {
    color: c.dangerText,
  },
  piiText: {
    ...textStyles.paragraphXSmall,
    color: c.textSecondary,
  },
  // The same field as components/ui/Input: 56 high, corner 16, a 1.5 px
  // strong border that turns red on error.
  input: {
    ...textStyles.paragraphMedium,
    fontSize: 17,
    lineHeight: undefined,
    minHeight: 56,
    backgroundColor: c.inputBackground,
    borderWidth: 1.5,
    borderColor: c.inputBorder,
    borderRadius: radii.field,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    color: c.textPrimary,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  inputError: {
    borderColor: c.dangerText,
  },
  iconInputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconInputText: {
    ...textStyles.paragraphMedium,
    lineHeight: undefined,
    flex: 1,
    color: c.textPrimary,
    padding: 0,
  },
  pickerValue: {
    ...textStyles.paragraphMedium,
    flex: 1,
    color: c.textPrimary,
  },
  placeholder: {
    color: c.inputPlaceholder,
  },
  pressed: {
    opacity: 0.82,
  },
  // A date is a tappable Bruma block, like the day block of "Crear salida".
  dateBlock: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.field,
    backgroundColor: c.surfaceMuted,
    borderWidth: 1.5,
    borderColor: c.surfaceMuted,
  },
  dateBlockError: {
    borderColor: c.dangerText,
  },
  dateValue: {
    ...textStyles.labelMedium,
    flex: 1,
    color: c.textPrimary,
  },
  dateValueEmpty: {
    ...textStyles.paragraphMedium,
    color: c.textSecondary,
  },
  dateConfirm: {
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  optionList: {
    paddingBottom: spacing.lg,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  optionText: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
  },
  structured: {
    gap: spacing.md,
  },
  structuredRow: {
    gap: spacing.xs,
  },
  subLabel: {
    ...textStyles.labelSmall,
    color: c.textSecondary,
  },
  placeholderBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: c.surfaceMuted,
    borderRadius: radii.card,
  },
  placeholderText: {
    ...textStyles.paragraphSmall,
    flex: 1,
    color: c.textPrimary,
  },
  error: {
    ...textStyles.paragraphSmall,
    color: c.dangerText,
    marginTop: spacing.sm,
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
    gap: spacing.xs,
    backgroundColor: c.surfaceMuted,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
  },
  chipText: {
    ...textStyles.labelSmall,
    color: c.textPrimary,
  },
  wheelRow: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  wheelColumn: {
    flex: 1,
    alignItems: "center",
  },
  wheelLabel: {
    ...textStyles.labelXSmall,
    color: c.textSecondary,
    marginBottom: spacing.sm,
  },
  wheelScroll: {
    height: 200,
    width: "100%",
  },
  wheelItem: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.field,
  },
  wheelItemSelected: {
    backgroundColor: c.surfaceMuted,
  },
  wheelItemText: {
    ...textStyles.paragraphMedium,
    color: c.textSecondary,
  },
  wheelItemTextSelected: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
  },
});
