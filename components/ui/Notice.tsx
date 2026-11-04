import { View, Text, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";

type NoticeKind = "info" | "positive" | "warning" | "negative";

interface NoticeProps {
  message: string;
  title?: string;
  kind?: NoticeKind;
  style?: StyleProp<ViewStyle>;
}

function getKind(c: ThemeTokens, kind: NoticeKind) {
  switch (kind) {
    case "positive":
      return { bg: c.successSubtle, fg: c.successText, icon: "checkmark-circle" as const };
    case "warning":
      return { bg: c.warningSubtle, fg: c.warningText, icon: "warning" as const };
    case "negative":
      return { bg: c.dangerSubtle, fg: c.dangerText, icon: "alert-circle" as const };
    default:
      return { bg: c.brandSubtle, fg: c.brand, icon: "information-circle" as const };
  }
}

/** Base's inline notification: a tinted block with an icon, never a border. */
export function Notice({ message, title, kind = "info", style }: NoticeProps) {
  const { tokens: c } = useTheme();
  const { bg, fg, icon } = getKind(c, kind);

  return (
    <View
      style={[styles.box, { backgroundColor: bg }, style]}
      accessibilityRole={kind === "negative" ? "alert" : undefined}
    >
      <Ionicons name={icon} size={20} color={fg} />
      <View style={styles.text}>
        {!!title && <Text style={[styles.title, { color: c.textPrimary }]}>{title}</Text>}
        <Text style={[styles.message, { color: title ? c.textSecondary : c.textPrimary }]}>
          {message}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.sm,
    alignItems: "flex-start",
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...textStyles.labelMedium,
  },
  message: {
    ...textStyles.paragraphSmall,
  },
});
