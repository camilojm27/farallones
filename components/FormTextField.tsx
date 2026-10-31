import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
  TouchableOpacity,
} from "react-native";
import React, { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { spacing } from "../constants/spacing";
import { typography } from "../constants/typography";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";

interface Props extends TextInputProps {
  label: string;
  errors?: string[];
  isPassword?: boolean;
}

export default function FormTextField({
  label,
  errors = [],
  isPassword = false,
  ...rest
}: Props) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const togglePasswordVisibility = () => {
    setIsPasswordVisible((prev) => !prev);
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.inputContainer, isFocused && styles.inputFocused, errors.length > 0 && styles.inputError]}>
        <TextInput
          style={styles.textInput}
          autoCapitalize="none"
          secureTextEntry={isPassword && !isPasswordVisible}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholderTextColor={c.textSecondary}
          {...rest}
        ></TextInput>
        {isPassword && (
          <TouchableOpacity
            onPress={togglePasswordVisibility}
            style={styles.icon}
          >
            <Ionicons
              name={isPasswordVisible ? "eye-off" : "eye"}
              size={24}
              color={c.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>
      {errors.map((error) => {
        return (
          <Text key={error} style={styles.error}>
            {error}
          </Text>
        );
      })}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    color: c.textPrimary,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.xs,
    fontSize: typography.sizes.sm,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: c.surface,
    borderRadius: 8,
    borderColor: c.border,
    borderWidth: 1,
  },
  inputFocused: {
    borderColor: c.brand,
    backgroundColor: c.surface,
  },
  inputError: {
    borderColor: c.danger,
  },
  textInput: {
    flex: 1,
    height: 48,
    paddingHorizontal: 14,
    color: c.textPrimary,
    fontSize: typography.sizes.base,
  },
  icon: {
    padding: 10,
    paddingRight: 14,
  },
  error: {
    color: c.dangerText,
    marginTop: spacing.xs,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
  },
});
