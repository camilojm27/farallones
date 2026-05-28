import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../constants/Colors";
import { typography } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { Sheet } from "./ui";
import type { RegistrationRequirement, ProfileFieldDataType } from "../types";

/**
 * FARA-36 — single render contract for any field coming out of
 * `FieldRequirementResolver`. Switches the input by `data_type` so enums
 * become pickers, dates show a calendar-hinted input, structured fields
 * get one sub-input per shape key, etc.
 */

type DynamicValue = string | number | Record<string, string> | null | undefined;

interface DynamicProfileFieldProps {
  requirement: RegistrationRequirement;
  value: DynamicValue;
  onChange: (value: DynamicValue) => void;
  error?: string;
}

function humanize(value: string): string {
  if (!value) return value;
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function isEnumWithOptions(req: RegistrationRequirement): boolean {
  return req.data_type === "enum" && Array.isArray(req.options) && req.options.length > 0;
}

export function DynamicProfileField({ requirement, value, onChange, error }: DynamicProfileFieldProps) {
  const dataType = (requirement.data_type ?? "string") as ProfileFieldDataType | string;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>
          {humanize(requirement.label.replace(/^profile\.fields\./, "").replace(/\.label$/, ""))}
          {requirement.is_required && <Text style={styles.required}> *</Text>}
        </Text>
        {requirement.is_pii && (
          <View style={styles.piiBadge}>
            <Ionicons name="lock-closed-outline" size={11} color={colors.mountainPurple} />
            <Text style={styles.piiText}>Privado</Text>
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

  if (isEnumWithOptions(requirement) || dataType === "select" || dataType === "radio") {
    return (
      <EnumPicker
        options={requirement.options ?? []}
        value={typeof value === "string" ? value : null}
        onChange={onChange}
        error={error}
        label={requirement.label}
      />
    );
  }

  if (dataType === "date") {
    return (
      <DateInput
        value={typeof value === "string" ? value : ""}
        onChange={onChange}
        error={error}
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
    return (
      <StructuredInput
        validationRules={requirement.validation_rules ?? {}}
        value={value && typeof value === "object" ? (value as Record<string, string>) : {}}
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
  return (
    <TextInput
      style={[styles.input, multiline && styles.multiline, error && styles.inputError]}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.gray}
      keyboardType={keyboardType}
      multiline={multiline}
      autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"}
    />
  );
}

interface DateInputProps {
  value: string;
  onChange: (value: string) => void;
  error: boolean;
}

function DateInput({ value, onChange, error }: DateInputProps) {
  return (
    <View style={[styles.input, styles.iconInputRow, error && styles.inputError]}>
      <Ionicons name="calendar-outline" size={16} color={colors.gray} style={styles.icon} />
      <TextInput
        style={styles.iconInputText}
        value={value}
        onChangeText={onChange}
        placeholder="AAAA-MM-DD"
        placeholderTextColor={colors.gray}
        keyboardType="numbers-and-punctuation"
        autoCapitalize="none"
      />
    </View>
  );
}

interface EnumPickerProps {
  options: string[];
  value: string | null;
  onChange: (value: string) => void;
  error: boolean;
  label: string;
}

function EnumPicker({ options, value, onChange, error, label }: EnumPickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <TouchableOpacity
        onPress={() => setOpen(true)}
        activeOpacity={0.7}
        style={[styles.input, styles.iconInputRow, error && styles.inputError]}
      >
        <Text style={[styles.pickerValue, !value && styles.placeholder]}>
          {value ? humanize(value) : "Selecciona una opción"}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.gray} />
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
                  {humanize(option)}
                </Text>
                {isSelected && (
                  <Ionicons name="checkmark" size={18} color={colors.mountainPurple} />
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
            {humanize(key)}
            {required.includes(key) && <Text style={styles.required}> *</Text>}
          </Text>
          <TextInput
            style={[styles.input, error && styles.inputError]}
            value={value[key] ?? ""}
            onChangeText={(text) => onChange({ ...value, [key]: text })}
            placeholder={humanize(key)}
            placeholderTextColor={colors.gray}
            keyboardType={key.toLowerCase().includes("phone") ? "phone-pad" : "default"}
          />
        </View>
      ))}
    </View>
  );
}

function IdentityDocumentPlaceholder() {
  return (
    <View style={styles.placeholderBox}>
      <Ionicons name="card-outline" size={18} color={colors.gray} />
      <Text style={styles.placeholderText}>
        Gestiona tus documentos de identidad desde Perfil.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
    color: colors.gray,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  required: {
    color: colors.adventureCoral,
  },
  piiBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(107, 76, 154, 0.1)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  piiText: {
    fontSize: 10,
    color: colors.mountainPurple,
    fontWeight: typography.weights.medium,
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lightGray,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  inputError: {
    borderColor: colors.adventureCoral,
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
    color: colors.rockGray,
    padding: 0,
  },
  pickerValue: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
  },
  placeholder: {
    color: colors.gray,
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
    backgroundColor: "rgba(107, 76, 154, 0.08)",
  },
  optionText: {
    fontSize: typography.sizes.base,
    color: colors.rockGray,
  },
  optionTextSelected: {
    color: colors.mountainPurple,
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
    color: colors.gray,
    fontWeight: typography.weights.medium,
  },
  placeholderBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.mistWhite,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.lightGray,
    borderStyle: "dashed",
  },
  placeholderText: {
    flex: 1,
    fontSize: typography.sizes.xs,
    color: colors.gray,
  },
  error: {
    color: colors.adventureCoral,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    marginTop: 4,
  },
});
