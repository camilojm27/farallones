import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { radii } from "../constants/radii";
import { useTheme } from "../hooks/useTheme";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";

interface AuthHeaderProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}

/**
 * The top of every auth screen: the brand mark, then a large left-aligned
 * heading — Base's onboarding layout rather than a centered splash.
 */
export function AuthHeader({ icon, title, subtitle }: AuthHeaderProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={styles.header}>
      <View style={styles.mark}>
        <Ionicons name={icon} size={28} color={c.onBrand} />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    header: {
      marginBottom: spacing["2xl"],
    },
    mark: {
      width: 56,
      height: 56,
      borderRadius: radii.md,
      backgroundColor: c.brand,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: spacing.xl,
    },
    title: {
      ...textStyles.headingLarge,
      color: c.textPrimary,
    },
    subtitle: {
      ...textStyles.paragraphMedium,
      color: c.textSecondary,
      marginTop: spacing.sm,
    },
  });
