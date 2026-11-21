import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button } from "./ui";
import { Icon } from "./ui/Icon";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import type { ThemeTokens } from "../theme";

/**
 * Shown instead of a screen's sections when its data failed to load and
 * nothing is cached, so a dead connection never reads as an empty account.
 */
export function LoadErrorState({ onRetry }: { onRetry: () => void }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Icon name="cloud-offline-outline" size={32} color={c.textPrimary} />
      <Text style={styles.text}>{t("errors.loadFailed")}</Text>
      <Button title={t("common.retry")} variant="secondary" size="small" onPress={onRetry} />
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      alignItems: "center",
      gap: spacing.md,
      paddingVertical: spacing["3xl"],
    },
    text: {
      ...textStyles.paragraphMedium,
      color: c.textSecondary,
      textAlign: "center",
    },
  });
