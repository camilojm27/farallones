import React, { useState, type ComponentRef, type Ref } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useTranslation } from "react-i18next";
import { Icon } from "./ui";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { radii } from "../constants/radii";
import { useTheme } from "../hooks/useTheme";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";

interface Props extends TextInputProps {
  label: string;
  /** The messages Zod (or the API) returns for this field; shown as sentences under it. */
  errors?: string[];
  isPassword?: boolean;
  /** Helper sentence under the field when there is no error. */
  hint?: string;
  /**
   * Reaches the inner `TextInput`. Pass react-hook-form's `field.ref` so
   * `setFocus` can move the cursor to the next field and to the first error.
   */
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const FIELD_HEIGHT = 56;
const REST_BORDER = 1.5;
const FOCUS_BORDER = 2;

/**
 * The form field (guide, section 5): label above in `labelSmall`, a 56-high
 * field with corner 16, a strong border at rest and a 2px Montaña rule on
 * focus (danger on error), the error as a sentence under it. Passwords get a
 * show/hide button with an accessible label.
 *
 * Takes the list of messages Zod returns, so it drops into a `Controller`.
 */
export default function FormTextField({
  label,
  errors = [],
  isPassword = false,
  hint,
  onFocus,
  onBlur,
  style,
  ref,
  ...rest
}: Props) {
  const { t } = useTranslation();
  const { tokens } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const error = errors.length > 0 ? errors.join("\n") : undefined;
  const thick = focused || !!error;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, focused && styles.fieldFocused, !!error && styles.fieldError]}>
        <TextInput
          ref={ref}
          style={[styles.input, thick && styles.inputThick, style]}
          autoCapitalize="none"
          accessibilityLabel={label}
          accessibilityHint={error}
          secureTextEntry={isPassword && !visible}
          placeholderTextColor={tokens.inputPlaceholder}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {isPassword && (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            style={styles.toggle}
            accessibilityRole="button"
            accessibilityLabel={visible ? t("auth.fields.hidePassword") : t("auth.fields.showPassword")}
          >
            <Icon name={visible ? "eye-off-outline" : "eye-outline"} size={22} color={tokens.textSecondary} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      marginBottom: spacing.lg,
    },
    label: {
      ...textStyles.labelSmall,
      color: c.textPrimary,
      marginBottom: spacing.sm,
    },
    field: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: FIELD_HEIGHT,
      backgroundColor: c.inputBackground,
      borderRadius: radii.field,
      borderColor: c.inputBorder,
      borderWidth: REST_BORDER,
    },
    fieldFocused: {
      borderColor: c.inputBorderFocused,
      borderWidth: FOCUS_BORDER,
    },
    fieldError: {
      borderColor: c.dangerText,
      borderWidth: FOCUS_BORDER,
    },
    input: {
      ...textStyles.paragraphMedium,
      fontSize: 17,
      lineHeight: undefined,
      flex: 1,
      minHeight: FIELD_HEIGHT - REST_BORDER * 2,
      paddingHorizontal: spacing.lg,
      color: c.textPrimary,
    },
    // The thicker rule eats half a point; the padding gives it back so the
    // text never shifts on focus.
    inputThick: {
      paddingHorizontal: spacing.lg - (FOCUS_BORDER - REST_BORDER),
    },
    toggle: {
      width: 48,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
      marginRight: spacing.xs,
    },
    error: {
      ...textStyles.paragraphSmall,
      color: c.dangerText,
      marginTop: spacing.sm,
    },
    hint: {
      ...textStyles.paragraphXSmall,
      color: c.textSecondary,
      marginTop: spacing.sm,
    },
  });
