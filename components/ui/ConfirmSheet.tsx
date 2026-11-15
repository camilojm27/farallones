import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button } from "./Button";
import { Sheet } from "./Sheet";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

/**
 * A decision in a sheet instead of an alert (guide, section 7): what will
 * happen, the action and a way back. System alerts stay only for destructive,
 * irreversible actions.
 */
export function ConfirmSheet({
  visible,
  onClose,
  title,
  message,
  confirmLabel,
  confirmVariant,
  onConfirm,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  message: string;
  confirmLabel: string;
  confirmVariant: "danger" | "inverse";
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <View style={styles.body}>
        <Text style={styles.text}>{message}</Text>
        <View style={styles.actions}>
          <Button title={confirmLabel} variant={confirmVariant} onPress={onConfirm} />
          <Button title={t("common.back")} variant="ghost" size="medium" onPress={onClose} />
        </View>
      </View>
    </Sheet>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    body: {
      gap: 18,
      paddingBottom: spacing.lg,
    },
    text: {
      ...textStyles.paragraphMedium,
      color: c.textPrimary,
    },
    actions: {
      gap: spacing.sm,
    },
  });
