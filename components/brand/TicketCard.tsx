import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

const NOTCH = 22;
const PADDING_X = 22;

interface TicketCardProps {
  /** Above the perforation: your seat and the time. */
  top: ReactNode;
  /** Below it: where to meet and a text action. */
  bottom?: ReactNode;
  /**
   * The color behind the card, so the side notches read as bites taken out
   * of it. Defaults to Noche, the ground of the "already going" screen.
   */
  notchColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * The paper ticket (guide, section 6): after signing up, the "already
 * going" state swaps the ticket bar for a light card with a notch on each
 * side and a dashed perforation between the two halves.
 */
export function TicketCard({ top, bottom, notchColor, style }: TicketCardProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const notch = { backgroundColor: notchColor ?? c.night };

  return (
    <View style={[styles.card, style]}>
      <View style={styles.half}>{top}</View>
      {bottom !== undefined && (
        <>
          <View style={styles.perforation} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <View style={[styles.notch, styles.notchLeft, notch]} />
            {/* iOS only dashes a border drawn on every side, so a taller dashed
                box is clipped down to its top edge. */}
            <View style={styles.dashes}>
              <View style={styles.dashesBox} />
            </View>
            <View style={[styles.notch, styles.notchRight, notch]} />
          </View>
          <View style={styles.half}>{bottom}</View>
        </>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    card: {
      backgroundColor: c.surface,
      borderRadius: radii.card,
      paddingVertical: spacing.lg + spacing.xs,
    },
    half: {
      paddingHorizontal: PADDING_X,
    },
    perforation: {
      height: NOTCH,
      marginVertical: spacing.xs,
      justifyContent: "center",
    },
    dashes: {
      marginHorizontal: PADDING_X,
      height: 2,
      overflow: "hidden",
    },
    dashesBox: {
      height: 8,
      borderWidth: 2,
      borderStyle: "dashed",
      borderColor: c.borderStrong,
    },
    notch: {
      position: "absolute",
      top: 0,
      width: NOTCH,
      height: NOTCH,
      borderRadius: NOTCH / 2,
    },
    notchLeft: {
      left: -NOTCH / 2,
    },
    notchRight: {
      right: -NOTCH / 2,
    },
  });
