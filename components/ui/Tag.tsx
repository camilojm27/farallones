import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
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
      return { bg: "transparent", border: c.border, text: c.textPrimary };
    case "selected":
      return { bg: c.textPrimary, border: c.textPrimary, text: c.textInverse };
    default:
      return { bg: c.surfaceMuted, border: c.surfaceMuted, text: c.textPrimary };
  }
}

/** Base's chip: a pill on a flat gray, inverted to ink when selected. */
export function Tag({ label, variant = "default", onRemove }: TagProps) {
  const { tokens } = useTheme();
  const { bg, border, text: textColor } = getVariant(tokens, variant);

  return (
    <View style={[styles.tag, { backgroundColor: bg, borderColor: border }]}>
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      {onRemove && (
        <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button">
          <Ionicons name="close" size={14} color={textColor} />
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
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  label: {
    ...textStyles.labelSmall,
  },
});
