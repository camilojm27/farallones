import { View, Text, Pressable, StyleSheet } from "react-native";
import { Icon } from "./Icon";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";

type TagVariant = "default" | "outline" | "selected";

interface TagProps {
  label: string;
  variant?: TagVariant;
  onRemove?: () => void;
}

function getVariant(c: ThemeTokens, variant: TagVariant): { bg: string; border: string; text: string } {
  switch (variant) {
    case "outline":
      return { bg: "transparent", border: c.borderStrong, text: c.textPrimary };
    case "selected":
      return { bg: c.inverseSurface, border: c.inverseSurface, text: c.onInverseSurface };
    default:
      return { bg: c.surfaceMuted, border: c.surfaceMuted, text: c.textPrimary };
  }
}

/** A chip: a pill on Bruma, outlined, or inverted to Noche when selected. */
export function Tag({ label, variant = "default", onRemove }: TagProps) {
  const { tokens } = useTheme();
  const { bg, border, text: textColor } = getVariant(tokens, variant);

  return (
    <View style={[styles.tag, { backgroundColor: bg, borderColor: border }]}>
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      {onRemove && (
        <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button">
          <Icon name="close" size={14} color={textColor} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: 32,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
  },
  label: {
    ...textStyles.labelSmall,
  },
});
