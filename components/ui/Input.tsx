import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
  Pressable,
} from "react-native";
import { useState } from "react";
import { Icon } from "./Icon";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  /** Helper text under the field when there is no error. */
  hint?: string;
  isPassword?: boolean;
}

/**
 * The text field (guide, section 5): a white field, 56 high, corner 16, with
 * a 1.5px strong border at rest and a 2px Montaña rule on focus (red on
 * error). The inner padding gives back the extra half point, so the text
 * never shifts when the rule thickens.
 */
export function Input({
  label,
  error,
  hint,
  isPassword = false,
  onFocus,
  onBlur,
  style,
  ...rest
}: InputProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const { tokens } = useTheme();
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.inputContainer,
          isFocused && styles.inputFocused,
          !!error && styles.inputError,
        ]}
      >
        <TextInput
          style={[styles.textInput, (isFocused || !!error) && styles.textInputThick, style]}
          autoCapitalize="none"
          secureTextEntry={isPassword && !isPasswordVisible}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          placeholderTextColor={tokens.inputPlaceholder}
          {...rest}
        />
        {isPassword && (
          <Pressable
            onPress={() => setIsPasswordVisible((prev) => !prev)}
            style={styles.icon}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Icon
              name={isPasswordVisible ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={tokens.textSecondary}
            />
          </Pressable>
        )}
      </View>
      {error ? (
        <View style={styles.messageRow}>
          <Icon name="alert-circle" size={14} color={tokens.dangerText} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const FIELD_HEIGHT = 56;
const REST_BORDER = 1.5;
const FOCUS_BORDER = 2;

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
    inputContainer: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: FIELD_HEIGHT,
      backgroundColor: c.inputBackground,
      borderRadius: radii.field,
      borderColor: c.inputBorder,
      borderWidth: REST_BORDER,
    },
    inputFocused: {
      borderColor: c.inputBorderFocused,
      borderWidth: FOCUS_BORDER,
    },
    inputError: {
      borderColor: c.dangerText,
      borderWidth: FOCUS_BORDER,
    },
    textInput: {
      ...textStyles.paragraphMedium,
      fontSize: 17,
      lineHeight: undefined,
      flex: 1,
      minHeight: FIELD_HEIGHT - REST_BORDER * 2,
      paddingHorizontal: spacing.lg,
      color: c.textPrimary,
    },
    textInputThick: {
      paddingHorizontal: spacing.lg - (FOCUS_BORDER - REST_BORDER),
    },
    icon: {
      paddingHorizontal: spacing.lg,
    },
    messageRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      marginTop: spacing.sm,
    },
    error: {
      ...textStyles.paragraphXSmall,
      color: c.dangerText,
      flexShrink: 1,
    },
    hint: {
      ...textStyles.paragraphXSmall,
      color: c.textSecondary,
      marginTop: spacing.sm,
    },
  });
