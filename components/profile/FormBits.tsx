import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

/** A field in a profile sheet: the label above in labelSmall, the control, and an error sentence under it. */
export function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  const styles = useThemedStyles(makeFormStyles);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

/** The text field of the profile sheets: corner 16, a strong 1.5 px contour that turns red on error. */
export function TextField({ invalid, style, ...props }: TextInputProps & { invalid?: boolean }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeFormStyles);
  return (
    <TextInput
      placeholderTextColor={c.inputPlaceholder}
      {...props}
      style={[styles.input, invalid && styles.inputInvalid, style]}
    />
  );
}

/** Two to six short options as pills; the chosen one is the inverse pill. */
export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { key: T; label: string }[];
  value: T | null;
  onChange: (key: T) => void;
  /** Read before each option by screen readers ("Tipo de documento"). */
  label: string;
}) {
  const styles = useThemedStyles(makeFormStyles);
  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
          >
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** An error the server gave back, as a sentence above the sheet's button. */
export function SheetError({ message }: { message?: string | null }) {
  const styles = useThemedStyles(makeFormStyles);
  if (!message) return null;
  return (
    <Text style={styles.sheetError} accessibilityRole="alert">
      {message}
    </Text>
  );
}

/** The first message of a Laravel validation error, or its plain message. */
export function serverMessage(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { errors?: Record<string, string[]>; message?: string } } })
    ?.response?.data;
  const first = data?.errors ? Object.values(data.errors).flat()[0] : undefined;
  return first ?? data?.message ?? fallback;
}

export const makeFormStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    field: {
      gap: spacing.sm,
    },
    label: {
      ...textStyles.labelSmall,
      color: c.textPrimary,
    },
    error: {
      ...textStyles.paragraphSmall,
      color: c.dangerText,
    },
    input: {
      ...textStyles.paragraphMedium,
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
    inputInvalid: {
      borderColor: c.dangerText,
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
    },
    chip: {
      minHeight: 44,
      paddingHorizontal: spacing.lg,
      borderRadius: radii.pill,
      backgroundColor: c.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    chipSelected: {
      backgroundColor: c.inverseSurface,
    },
    chipText: {
      ...textStyles.labelSmall,
      color: c.textPrimary,
    },
    chipTextSelected: {
      color: c.onInverseSurface,
    },
    pressed: {
      opacity: 0.82,
    },
    sheetError: {
      ...textStyles.paragraphSmall,
      color: c.dangerText,
    },
  });
