import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface BrandMarkProps {
  /** Width of the mark; the bars scale with it. */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * The brand mark: a trail blaze, two painted bars, Alba over Montaña. It
 * opens the sign-in screens and marks progress in step-by-step forms.
 */
export function BrandMark({ size = 44, style }: BrandMarkProps) {
  const styles = useThemedStyles(makeStyles);
  const bar = { height: Math.round(size * 0.27), borderRadius: Math.max(2, Math.round(size * 0.07)) };
  return (
    <View style={[{ width: size, gap: Math.round(size * 0.11) }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[bar, styles.top]} />
      <View style={[bar, styles.bottom]} />
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    top: { backgroundColor: c.action },
    bottom: { backgroundColor: c.brand },
  });
