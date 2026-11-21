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
import { Icon, type IconName } from "./Icon";
import { fonts, textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";

/**
 * Button hierarchy (guide, sections 3 and 5). Every button is a pill.
 * - `primary`   — Alba: the one main action on a screen.
 * - `secondary` — Bruma fill for the alternatives next to it.
 * - `inverse`   — Noche (Bruma in the dark): "Continue" in step-by-step
 *                 forms, where Alba is saved for the last step.
 * - `ghost`     — text only, in the link color, for low-emphasis actions.
 * - `danger`    — destructive actions, on the red tint.
 */
type ButtonVariant = "primary" | "secondary" | "inverse" | "night" | "ghost" | "danger";
type ButtonSize = "large" | "medium" | "small";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon drawn before the title. */
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

function getVariant(c: ThemeTokens, variant: ButtonVariant): { bg: string; text: string } {
  switch (variant) {
    case "secondary":
      return { bg: c.surfaceMuted, text: c.textPrimary };
    case "inverse":
      return { bg: c.inverseSurface, text: c.onInverseSurface };
    case "night":
      // A quiet button sitting on a Noche panel.
      return { bg: c.nightRaised, text: c.onNight };
    case "ghost":
      return { bg: "transparent", text: c.brandStrong };
    case "danger":
      return { bg: c.dangerSubtle, text: c.dangerText };
    default:
      return { bg: c.action, text: c.onAction };
  }
}

const HEIGHTS: Record<ButtonSize, number> = { large: 56, medium: 48, small: 40 };
const PADDING: Record<ButtonSize, number> = { large: 28, medium: spacing.xl, small: spacing.lg };
/** Buttons are Plex Sans 700 at every size. */
const LABELS = {
  large: textStyles.labelLarge,
  medium: textStyles.labelMedium,
  small: { ...textStyles.labelSmall, fontFamily: fonts.bold },
} as const;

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
  const label = LABELS[size];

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
          paddingHorizontal: PADDING[size],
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
          {icon && <Icon name={icon} size={size === "small" ? 16 : 20} color={textColor} />}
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
    borderRadius: radii.pill,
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
