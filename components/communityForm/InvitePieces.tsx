import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Skeleton } from "../ui";
import { fieldLabel } from "../../utils/labels";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";
import type { InvitePreview } from "../../types";

/** Height of the invite's cover: the same as the community detail's. */
export const INVITE_COVER_HEIGHT = 240;
/** How far the page panel rides over the cover. */
export const PANEL_OVERLAP = 28;
export const INVITE_AVATAR_SIZE = 80;

/** The landing's silhouette while the invite loads: cover, avatar and lines. */
export function InviteSkeleton() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Skeleton height={INVITE_COVER_HEIGHT} radius={0} />
      <View style={styles.skeletonPanel}>
        <View style={styles.skeletonAvatar}>
          <Skeleton width={INVITE_AVATAR_SIZE} height={INVITE_AVATAR_SIZE} radius={radii.card} />
        </View>
        <Skeleton width="70%" height={32} />
        <Skeleton width="90%" height={16} />
        <Skeleton width="60%" height={16} />
      </View>
    </View>
  );
}

/**
 * What the community will ask for, before signing in: one row per field,
 * the field in bold and a sentence under it.
 */
export function RequirementList({ requirements }: { requirements: InvitePreview["field_requirements"] }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  return (
    <View>
      {requirements.map((field) => {
        const key = field.field_key ?? `custom:${field.custom_field_id}`;
        const sentence = [
          field.is_required ? t("invite.fieldRequired") : t("invite.fieldOptional"),
          field.verification_level === "org_verified" ? t("invite.fieldVerified") : null,
        ]
          .filter(Boolean)
          .join(" ");
        return (
          <View key={key} style={styles.row}>
            <Text style={styles.rowTitle}>{fieldLabel(field.label)}</Text>
            <Text style={styles.rowText}>{sentence}</Text>
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    skeletonPanel: {
      marginTop: -PANEL_OVERLAP,
      borderTopLeftRadius: radii.sheet,
      borderTopRightRadius: radii.sheet,
      backgroundColor: c.background,
      paddingHorizontal: spacing.screen,
      gap: spacing.md,
    },
    skeletonAvatar: {
      marginTop: -INVITE_AVATAR_SIZE / 2,
      padding: 4,
      borderRadius: radii.card + 4,
      backgroundColor: c.background,
      alignSelf: "flex-start",
    },
    row: {
      paddingVertical: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
      gap: 2,
    },
    rowTitle: { ...textStyles.labelMedium, color: c.textPrimary },
    rowText: { ...textStyles.paragraphSmall, color: c.textSecondary },
  });
