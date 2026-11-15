import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Icon } from "../ui/Icon";
import { fonts, textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { notificationIcon } from "./inbox";
import type { AppNotification } from "../../types";
import type { ThemeTokens } from "../../theme";

/**
 * One notice: a mark for its kind in a Bruma disc, the title, the body as a
 * sentence and when it happened in words. Unread is told by the title's
 * weight and a small Ají dot, and the accessible label says "sin leer".
 */
export function NotificationRow({
  item,
  when,
  onPress,
}: {
  item: AppNotification;
  when: string;
  onPress: () => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const unread = !item.read_at;
  const label = [unread ? t("notifications.unreadA11y") : null, item.title, item.body, when]
    .filter(Boolean)
    .join(". ");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.disc}>
        <Icon name={notificationIcon(item.type)} size={20} color={c.textPrimary} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, unread && styles.titleUnread]}>{item.title}</Text>
        {!!item.body && <Text style={styles.body}>{item.body}</Text>}
        <Text style={styles.when}>{when}</Text>
      </View>
      {unread && <View style={styles.dot} />}
    </Pressable>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.md,
      paddingVertical: spacing.lg,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    pressed: {
      backgroundColor: c.surfaceMuted,
    },
    disc: {
      width: 40,
      height: 40,
      borderRadius: radii.pill,
      backgroundColor: c.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    text: {
      flex: 1,
      gap: 2,
    },
    title: {
      ...textStyles.labelMedium,
      fontFamily: fonts.regular,
      color: c.textPrimary,
    },
    titleUnread: {
      fontFamily: fonts.bold,
    },
    body: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
    },
    when: {
      ...textStyles.paragraphXSmall,
      color: c.textSecondary,
      marginTop: 2,
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: radii.pill,
      backgroundColor: c.spice,
      marginTop: spacing.sm,
    },
  });
