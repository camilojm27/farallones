import { View, Text, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { Button } from "./Button";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface EmptyStateProps {
  /** What is true right now: "Nadie ha pedido entrar." */
  title: string;
  /** What to do about it, as a sentence. */
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * An empty list (guide, section 7): a sentence that says what to do and a
 * button. Left-aligned like the rest of the page, with no icon or
 * illustration standing in for content.
 */
export function EmptyState({ title, message, actionLabel, onAction, style }: EmptyStateProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.title}>{title}</Text>
      {!!message && <Text style={styles.message}>{message}</Text>}
      {!!actionLabel && !!onAction && (
        <Button
          title={actionLabel}
          variant="secondary"
          size="medium"
          onPress={onAction}
          style={styles.action}
        />
      )}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      paddingVertical: spacing.xl,
      gap: spacing.xs,
      alignItems: "flex-start",
    },
    title: {
      ...textStyles.labelLarge,
      color: c.textPrimary,
    },
    message: {
      ...textStyles.paragraphMedium,
      color: c.textSecondary,
    },
    action: {
      marginTop: spacing.md,
    },
  });
