import { View, Text, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { DISPLAY_MAX_FONT_SCALE, textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";
import { IconButton } from "./IconButton";

interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  /** Shows the round back button above the title. */
  back?: boolean | (() => void);
  /** Controls on the right of the top row (icon buttons, a text action). */
  actions?: React.ReactNode;
  /** `large` is the tab-root title; `compact` fits detail and form screens. */
  size?: "large" | "compact";
  style?: StyleProp<ViewStyle>;
}

/**
 * The screen header: navigation on a top row, then the title aligned to the
 * left edge in the display face — no centered nav-bar title. `large` uses
 * the wide cut; `compact` (inner screens) the narrower one.
 */
export function ScreenHeader({
  title,
  subtitle,
  back,
  actions,
  size = "large",
  style,
}: ScreenHeaderProps) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const showTopRow = !!back || !!actions;

  return (
    <View style={[styles.container, style]}>
      {showTopRow && (
        <View style={styles.topRow}>
          {back ? (
            <IconButton
              icon="arrow-back"
              accessibilityLabel={t("common.back")}
              onPress={typeof back === "function" ? back : () => router.back()}
            />
          ) : (
            <View />
          )}
          {actions && <View style={styles.actions}>{actions}</View>}
        </View>
      )}
      {!!title && (
        <Text
          style={[styles.title, size === "compact" && styles.titleCompact]}
          accessibilityRole="header"
          maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}
        >
          {title}
        </Text>
      )}
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.sm,
      paddingBottom: spacing.lg,
      gap: spacing.xs,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: spacing.md,
    },
    actions: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    title: {
      ...textStyles.headingLarge,
      color: c.textPrimary,
    },
    titleCompact: {
      ...textStyles.headingSmall,
    },
    subtitle: {
      ...textStyles.paragraphMedium,
      color: c.textSecondary,
    },
  });
