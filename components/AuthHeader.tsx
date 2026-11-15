import { Text, StyleSheet, View } from "react-native";
import { textStyles, DISPLAY_MAX_FONT_SCALE } from "../constants/typography";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";

export function AuthHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const styles = useThemedStyles(makeStyles);
  return <View style={styles.header}>
    <Text accessibilityRole="header" maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE} style={styles.title}>{title}</Text>
    {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
  </View>;
}
const makeStyles = (c: ThemeTokens) => StyleSheet.create({
  header: { gap: 12, marginBottom: 24 },
  title: { ...textStyles.headingSmall, color: c.textPrimary },
  subtitle: { ...textStyles.paragraphMedium, color: c.textSecondary },
});
