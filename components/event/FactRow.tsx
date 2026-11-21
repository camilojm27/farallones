import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Icon } from "../ui/Icon";
import { DateBlock } from "../brand";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { formatClock, formatWeekdayClock } from "../../utils/eventPresentation";
import type { ThemeTokens } from "../../theme";

/** The two text roles of a fact: the fact in bold and its explanation. Shared by the event pieces. */
export const makeFactStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    title: {
      ...textStyles.labelMedium,
      color: c.textPrimary,
    },
    detail: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
    },
    row: {
      paddingVertical: 14,
      borderTopWidth: 1,
      borderTopColor: c.border,
      gap: spacing.sm,
    },
    inline: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
    },
    body: {
      flex: 1,
      minWidth: 0,
    },
    pressed: {
      backgroundColor: c.surfaceMuted,
    },
    textAction: {
      paddingVertical: spacing.sm,
      alignSelf: "flex-start",
    },
    textActionLabel: {
      ...textStyles.labelMedium,
      fontSize: 15,
      color: c.brandStrong,
    },
    dateRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.lg,
    },
    dateTitle: {
      ...textStyles.labelLarge,
      fontSize: 18,
      color: c.textPrimary,
    },
  });

/** A text action in the link color ("Cómo llegar"). */
export function TextAction({ label, onPress }: { label: string; onPress: () => void }) {
  const styles = useThemedStyles(makeFactStyles);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={styles.textAction}>
      <Text style={styles.textActionLabel}>{label}</Text>
    </Pressable>
  );
}

/** A fact on the panel: the fact in bold, its explanation beneath, an optional text action. */
export function FactRow({
  title,
  detail,
  action,
  onPress,
  chevron = false,
}: {
  title: string;
  detail?: string;
  action?: { label: string; onPress: () => void };
  onPress?: () => void;
  chevron?: boolean;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeFactStyles);
  const body = (
    <>
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        {!!detail && (
          <Text style={styles.detail} numberOfLines={2}>
            {detail}
          </Text>
        )}
      </View>
      {action && <TextAction label={action.label} onPress={action.onPress} />}
      {chevron && <Icon name="chevron-forward" size={20} color={c.textMuted} />}
    </>
  );
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.row, styles.inline, pressed && styles.pressed]}
      >
        {body}
      </Pressable>
    );
  }
  return <View style={[styles.row, styles.inline]}>{body}</View>;
}

/** The first row of the panel: the Alba date block, weekday and time, and the return time. */
export function EventDateRow({ startsAt, endsAt }: { startsAt: string; endsAt: string | null }) {
  const { t, i18n } = useTranslation();
  const styles = useThemedStyles(makeFactStyles);
  return (
    <View style={styles.dateRow}>
      <DateBlock iso={startsAt} size="detail" tone="action" />
      <View style={styles.body}>
        <Text style={styles.dateTitle}>{formatWeekdayClock(startsAt, i18n.language)}</Text>
        {endsAt && (
          <Text style={styles.detail}>{t("eventDetail.returnAt", { time: formatClock(endsAt, i18n.language) })}</Text>
        )}
      </View>
    </View>
  );
}
