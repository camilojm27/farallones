import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../constants/Colors";
import { typography } from "../../constants/typography";
import { spacing } from "../../constants/spacing";

type TagVariant = "default" | "outline";

interface TagProps {
  label: string;
  variant?: TagVariant;
  onRemove?: () => void;
}

const variantStyles: Record<TagVariant, { bg: string; border: string; text: string }> = {
  default: { bg: "rgba(107, 76, 154, 0.08)", border: "transparent", text: colors.mountainPurple },
  outline: { bg: "transparent", border: colors.lightGray, text: colors.rockGray },
};

export function Tag({ label, variant = "default", onRemove }: TagProps) {
  const { bg, border, text: textColor } = variantStyles[variant];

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
