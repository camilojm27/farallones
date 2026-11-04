import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
  ViewStyle,
  TextStyle,
  StyleProp,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";

/**
 * Base's button hierarchy:
 * - `primary`   — the one bold action on a screen (dawn yellow).
 * - `secondary` — a flat gray fill for the alternatives next to it.
 * - `ghost`     — text only, for low-emphasis and inline actions.
 * - `danger`    — destructive actions, on its own tint.
 */
type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "large" | "medium" | "small";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ionicons name drawn before the title. */
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

function getVariant(c: ThemeTokens, variant: ButtonVariant): { bg: string; text: string } {
  switch (variant) {
    case "secondary":
      return { bg: c.surfaceMuted, text: c.textPrimary };
    case "ghost":
      return { bg: "transparent", text: c.textPrimary };
    case "danger":
      return { bg: c.dangerSubtle, text: c.dangerText };
    default:
      return { bg: c.action, text: c.onAction };
  }
}

const HEIGHTS: Record<ButtonSize, number> = { large: 56, medium: 48, small: 36 };

export function Button({
  title,
  onPress,
  variant = "primary",
  size = "large",
  icon,
  disabled = false,
  loading = false,
  style,
  textStyle,
}: ButtonProps) {
  const { tokens } = useTheme();
  const { bg, text: textColor } = getVariant(tokens, variant);
  const isDisabled = disabled || loading;
  const label = size === "small" ? textStyles.labelSmall : textStyles.labelMedium;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          minHeight: HEIGHTS[size],
          paddingHorizontal: size === "small" ? spacing.md : spacing.lg,
        },
        pressed && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <View style={styles.content}>
          {icon && <Ionicons name={icon} size={size === "small" ? 16 : 20} color={textColor} />}
          <Text style={[label, { color: textColor }, textStyle]} numberOfLines={1}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.82,
  },
  disabled: {
    opacity: 0.4,
  },
});
