import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
  Pressable,
} from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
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
 * Base's text field: a flat gray fill with no resting border. Focus and error
 * draw a 2px rule; the rule is always there in the fill color so nothing
 * shifts when it lights up.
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
          style={[styles.textInput, style]}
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
            <Ionicons
              name={isPasswordVisible ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={tokens.textSecondary}
            />
          </Pressable>
        )}
      </View>
      {error ? (
        <View style={styles.messageRow}>
          <Ionicons name="alert-circle" size={14} color={tokens.dangerText} />
          <Text style={styles.error}>{error}</Text>
        </View>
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
    inputContainer: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: c.inputBackground,
      borderRadius: radii.sm,
      borderColor: c.inputBorder,
      borderWidth: 2,
    },
    inputFocused: {
      borderColor: c.inputBorderFocused,
    },
    inputError: {
      borderColor: c.dangerText,
    },
    textInput: {
      ...textStyles.paragraphMedium,
      lineHeight: undefined,
      flex: 1,
      minHeight: 48,
      paddingHorizontal: spacing.md,
      color: c.textPrimary,
    },
    icon: {
      paddingHorizontal: spacing.md,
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
