import { Children } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Icon } from "../ui/Icon";
import { SectionHeader, Skeleton } from "../ui";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

/**
 * A group of profile data by purpose: a title in labelLarge, one sentence on
 * who sees it (said once here, not as a padlock on each row), then the rows.
 */
export function ProfileGroup({
  title,
  privacy,
  actionLabel,
  onAction,
  children,
}: {
  title: string;
  privacy: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: React.ReactNode;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.group}>
      <SectionHeader title={title} actionLabel={actionLabel} onAction={onAction} style={styles.header} />
      <Text style={styles.privacy}>{privacy}</Text>
      {Children.toArray(children).length > 0 && <View style={styles.rows}>{children}</View>}
    </View>
  );
}

/**
 * One fact of the profile: what it is, then its value as a person reads it.
 * A missing value says "Sin completar" in the muted color, and the row stays
 * tappable so it can be filled right there.
 */
export function ProfileRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string | null;
  onPress?: () => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const shown = value ?? t("profile.notCompleted");
  const body = (
    <>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, value === null && styles.valueMissing]} numberOfLines={3}>
          {shown}
        </Text>
      </View>
      {onPress && <Icon name="chevron-forward" size={20} color={c.textMuted} />}
    </>
  );
  if (!onPress) {
    return <View style={styles.row}>{body}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${shown}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

/** Silhouette of a group while the profile loads: a title, a sentence and three rows. */
export function ProfileGroupSkeleton() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.group} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Skeleton width="40%" height={20} style={styles.skeletonTitle} />
      <Skeleton width="85%" height={14} />
      <View style={styles.rows}>
        {[0, 1, 2].map((index) => (
          <View key={index} style={styles.row}>
            <View style={styles.text}>
              <Skeleton width="30%" height={12} />
              <Skeleton width={index % 2 ? "45%" : "60%"} height={16} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    group: {
      paddingHorizontal: spacing.screen,
      marginTop: spacing.lg,
    },
    header: {
      marginBottom: spacing.xs,
    },
    privacy: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
      marginBottom: spacing.md,
    },
    rows: {
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      minHeight: 64,
      paddingVertical: spacing.md,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    pressed: {
      backgroundColor: c.surfaceMuted,
    },
    text: {
      flex: 1,
      gap: spacing.xs,
    },
    label: {
      ...textStyles.labelSmall,
      color: c.textSecondary,
    },
    value: {
      ...textStyles.labelMedium,
      color: c.textPrimary,
    },
    valueMissing: {
      ...textStyles.paragraphMedium,
      color: c.textMuted,
    },
    skeletonTitle: {
      marginTop: spacing.xl,
      marginBottom: spacing.sm,
    },
  });
