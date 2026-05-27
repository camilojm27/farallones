import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { colors } from "../../constants/Colors";
import { typography } from "../../constants/typography";
import { spacing } from "../../constants/spacing";

type BadgeVariant = "default" | "success" | "warning" | "error" | "info" | "purple";

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string }> = {
  default: { bg: colors.lightGray, text: colors.rockGray },
  success: { bg: "rgba(90, 140, 111, 0.12)", text: colors.trailGreen },
  warning: { bg: "rgba(245, 184, 0, 0.15)", text: colors.dawnYellow },
  error: { bg: "rgba(255, 107, 107, 0.12)", text: colors.adventureCoral },
  info: { bg: "rgba(107, 76, 154, 0.1)", text: colors.mountainPurple },
  purple: { bg: colors.mountainPurple, text: colors.white },
};

export function Badge({ label, variant = "default", style }: BadgeProps) {
  const { bg, text: textColor } = variantStyles[variant];

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  label: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
