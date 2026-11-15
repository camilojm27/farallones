import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button } from "../ui";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

/**
 * The profile's one strong block: how many of the data outings usually ask
 * for are still missing, and a way through them. Drawn in the Alba tint so it
 * reads first without competing with the Alba save button inside the sheet.
 * Not rendered when nothing is missing.
 */
export function MissingDataBlock({ count, onComplete }: { count: number; onComplete: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  if (count === 0) return null;
  return (
    <View style={styles.block}>
      <Text style={styles.title} accessibilityRole="header">
        {t("profile.missing", { count })}
      </Text>
      <Text style={styles.hint}>{t("profile.missingHint")}</Text>
      <Button title={t("profile.complete")} variant="inverse" size="medium" onPress={onComplete} style={styles.action} />
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    block: {
      backgroundColor: c.actionSubtle,
      borderRadius: radii.card,
      padding: spacing.xl,
      gap: spacing.xs,
      alignItems: "flex-start",
    },
    title: {
      ...textStyles.labelLarge,
      color: c.textPrimary,
    },
    hint: {
      ...textStyles.paragraphSmall,
      color: c.textPrimary,
    },
    action: {
      marginTop: spacing.md,
    },
  });
