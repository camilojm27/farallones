import { View, Text, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";

type BadgeVariant = "default" | "success" | "warning" | "error" | "info" | "purple" | "highlight";

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: StyleProp<ViewStyle>;
}

/** Text over a tint always uses the `*Text` token: the plain accents fail AA. */
function getVariant(c: ThemeTokens, variant: BadgeVariant): { bg: string; text: string } {
  switch (variant) {
    case "success":
      return { bg: c.successSubtle, text: c.successText };
    case "warning":
      return { bg: c.warningSubtle, text: c.warningText };
    case "error":
      return { bg: c.dangerSubtle, text: c.dangerText };
    case "info":
      return { bg: c.brandSubtle, text: c.brand };
    case "purple":
      return { bg: c.brand, text: c.onBrand };
    case "highlight":
      return { bg: c.highlight, text: c.onHighlight };
    default:
      return { bg: c.surfaceMuted, text: c.textPrimary };
  }
}

/** Base's badge: a small square-cornered label in sentence case. */
export function Badge({ label, variant = "default", style }: BadgeProps) {
  const { tokens } = useTheme();
  const { bg, text: textColor } = getVariant(tokens, variant);

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.label, { color: textColor }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.xs,
    alignSelf: "flex-start",
  },
  label: {
    ...textStyles.labelXSmall,
  },
});
