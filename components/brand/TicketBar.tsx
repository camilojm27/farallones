import type { ReactNode } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTabBarClearance } from "../../hooks/useTabBarClearance";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface TicketBarProps {
  /** What helps decide ("4 spots left"). */
  title: string;
  /** A line under it ("No need to be a member"). */
  subtitle?: string;
  /** The action, usually a primary Button. Omitted when there is only a note. */
  children?: ReactNode;
  /**
   * The screen shows the floating tab bar, so the ticket sits above it.
   * Off for screens that own the bottom edge.
   */
  aboveTabBar?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * The ticket bar (guide, section 6): the floating bar with an event's main
 * action. Solid inverse surface on both platforms (never glass: it has to
 * read over any photo), a pill, and one of the few things with a shadow.
 * Only on event detail and on flows that end in signing up.
 */
export function TicketBar({ title, subtitle, children, aboveTabBar = true, style }: TicketBarProps) {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const tabBarClearance = useTabBarClearance();
  const bottom = aboveTabBar ? tabBarClearance - spacing.sm : Math.max(insets.bottom, spacing.lg) + spacing.sm;

  return (
    <View style={[styles.wrapper, { bottom }, style]} pointerEvents="box-none">
      <View style={styles.bar}>
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={children ? 1 : 2}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
        {children ? <View style={styles.action}>{children}</View> : null}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    wrapper: {
      position: "absolute",
      left: spacing.lg,
      right: spacing.lg,
    },
    bar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
      minHeight: 72,
      paddingVertical: spacing.md,
      paddingRight: spacing.md,
      paddingLeft: 22,
      borderRadius: radii.pill,
      backgroundColor: c.inverseSurface,
      shadowColor: c.shadow,
      shadowOpacity: 0.3,
      shadowRadius: 30,
      shadowOffset: { width: 0, height: 14 },
      elevation: 14,
    },
    text: {
      flex: 1,
      gap: 2,
    },
    title: {
      ...textStyles.labelMedium,
      color: c.onInverseSurface,
    },
    subtitle: {
      ...textStyles.paragraphXSmall,
      color: c.onInverseSurfaceMuted,
    },
    action: {
      flexShrink: 0,
    },
  });
