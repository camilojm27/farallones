import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { typography } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";

type TagVariant = "default" | "outline";

interface TagProps {
  label: string;
  variant?: TagVariant;
  onRemove?: () => void;
}

function getVariant(
  c: ThemeTokens,
  variant: TagVariant
): { bg: string; border: string; text: string } {
  return variant === "outline"
    ? { bg: "transparent", border: c.border, text: c.textPrimary }
    : { bg: c.brandSubtle, border: "transparent", text: c.brand };
}

export function Tag({ label, variant = "default", onRemove }: TagProps) {
  const { tokens } = useTheme();
  const { bg, border, text: textColor } = getVariant(tokens, variant);

  return (
    <View style={[styles.tag, { backgroundColor: bg, borderColor: border, borderWidth: border === "transparent" ? 0 : 1 }]}>
      <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      {onRemove && (
        <TouchableOpacity onPress={onRemove} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close" size={14} color={textColor} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
  },
  label: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
  },
});
