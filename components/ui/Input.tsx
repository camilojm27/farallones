import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TextInputProps,
  TouchableOpacity,
} from "react-native";
import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/Colors";
import { typography } from "../../constants/typography";
import { spacing } from "../../constants/spacing";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  isPassword?: boolean;
}

export function Input({ label, error, isPassword = false, ...rest }: InputProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.inputContainer,
          isFocused && styles.inputFocused,
          error && styles.inputError,
        ]}
      >
        <TextInput
          style={styles.textInput}
          autoCapitalize="none"
          secureTextEntry={isPassword && !isPasswordVisible}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholderTextColor={colors.gray}
          {...rest}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setIsPasswordVisible((prev) => !prev)} style={styles.icon}>
            <Ionicons
              name={isPasswordVisible ? "eye-off" : "eye"}
              size={20}
              color={colors.gray}
            />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    color: colors.rockGray,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.xs,
    fontSize: typography.sizes.sm,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 12,
    borderColor: colors.lightGray,
    borderWidth: 1,
  },
  inputFocused: {
    borderColor: colors.mountainPurple,
  },
  inputError: {
    borderColor: colors.adventureCoral,
  },
  textInput: {
    flex: 1,
    height: 48,
    paddingHorizontal: 14,
    color: colors.rockGray,
    fontSize: typography.sizes.base,
  },
  icon: {
    padding: 10,
    paddingRight: 14,
  },
  error: {
    color: colors.adventureCoral,
    marginTop: spacing.xs,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
  },
});
