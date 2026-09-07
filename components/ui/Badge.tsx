import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { typography } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";

type BadgeVariant = "default" | "success" | "warning" | "error" | "info" | "purple";

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
}

function getVariant(c: ThemeTokens, variant: BadgeVariant): { bg: string; text: string } {
  switch (variant) {
    case "success":
      return { bg: c.successSubtle, text: c.success };
    // warningText rather than warning: yellow on a yellow tint is unreadable.
    case "warning":
      return { bg: c.warningSubtle, text: c.warningText };
    case "error":
      return { bg: c.dangerSubtle, text: c.danger };
    case "info":
      return { bg: c.brandSubtle, text: c.brand };
    case "purple":
      return { bg: c.brand, text: c.onBrand };
    default:
      return { bg: c.surfaceMuted, text: c.textPrimary };
  }
}

export function Badge({ label, variant = "default", style }: BadgeProps) {
  const { tokens } = useTheme();
  const { bg, text: textColor } = getVariant(tokens, variant);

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
