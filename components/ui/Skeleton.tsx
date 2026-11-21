import { View, StyleSheet, StyleProp, ViewStyle, DimensionValue } from "react-native";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * One block of a loading silhouette (guide, section 7): a screen that is
 * loading draws the shape of what is coming, never a centered spinner.
 */
export function Skeleton({ width = "100%", height = 16, radius = radii.xs, style }: SkeletonProps) {
  const styles = useThemedStyles(makeStyles);
  return <View style={[styles.block, { width, height, borderRadius: radius }, style]} />;
}

interface SkeletonRowsProps {
  count?: number;
  /** What sits on the left of each row: a round person, a community square or nothing. */
  leading?: "person" | "community" | "none";
  style?: StyleProp<ViewStyle>;
}

/** Silhouette of a list: a leading shape and two lines per row. */
export function SkeletonRows({ count = 4, leading = "person", style }: SkeletonRowsProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View
      style={[styles.rows, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.row}>
          {leading !== "none" && (
            <Skeleton width={44} height={44} radius={leading === "person" ? 22 : radii.dateBlock} />
          )}
          <View style={styles.lines}>
            <Skeleton width={index % 2 ? "52%" : "64%"} height={16} />
            <Skeleton width={index % 2 ? "78%" : "44%"} height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    block: {
      backgroundColor: c.skeleton,
    },
    rows: {
      gap: spacing.xl,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
    },
    lines: {
      flex: 1,
      gap: spacing.sm,
    },
  });
