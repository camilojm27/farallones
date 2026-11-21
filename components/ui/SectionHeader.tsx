import { View, Text, Pressable, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface SectionHeaderProps {
  title: string;
  /** A text action on the right ("See all", "Edit"). */
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * A section title: a short phrase in Plex Sans 700, never a small uppercase
 * label, with an optional text action in the link color.
 */
export function SectionHeader({ title, actionLabel, onAction, style }: SectionHeaderProps) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={[styles.row, style]}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {actionLabel && onAction && (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
      marginTop: spacing.xl,
      marginBottom: spacing.sm,
    },
    title: {
      ...textStyles.labelLarge,
      color: c.textPrimary,
      flexShrink: 1,
    },
    action: {
      ...textStyles.labelMedium,
      color: c.brandStrong,
    },
  });
