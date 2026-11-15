import { StyleSheet, View } from "react-native";
import { radii } from "../../constants/radii";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";
import { makeFactStyles } from "./FactRow";
import { PANEL_OVERLAP, POSTER_HEIGHT } from "./EventPoster";

/** Loading silhouette in the shape of the poster screen: poster, date row, two facts. */
export function DetailSkeleton() {
  const styles = useThemedStyles(makeStyles);
  const fact = useThemedStyles(makeFactStyles);
  return (
    <View style={styles.container} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.block, styles.poster]} />
      <View style={styles.panel}>
        <View style={fact.dateRow}>
          <View style={[styles.block, styles.date]} />
          <View style={[fact.body, styles.lines]}>
            <View style={[styles.block, styles.line]} />
            <View style={[styles.block, styles.lineShort]} />
          </View>
        </View>
        {[0, 1].map((i) => (
          <View key={i} style={[fact.row, styles.lines]}>
            <View style={[styles.block, styles.line]} />
            <View style={[styles.block, styles.lineShort]} />
          </View>
        ))}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    block: {
      backgroundColor: c.skeleton,
      borderRadius: radii.xs,
    },
    poster: {
      height: POSTER_HEIGHT,
      borderRadius: 0,
    },
    panel: {
      marginTop: -PANEL_OVERLAP,
      backgroundColor: c.background,
      borderTopLeftRadius: radii.sheet,
      borderTopRightRadius: radii.sheet,
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.xl,
      gap: 22,
    },
    date: {
      width: 68,
      height: 72,
      borderRadius: radii.dateBlock,
    },
    lines: {
      gap: spacing.sm,
    },
    line: {
      width: "70%",
      height: 16,
    },
    lineShort: {
      width: "45%",
      height: 12,
    },
  });
