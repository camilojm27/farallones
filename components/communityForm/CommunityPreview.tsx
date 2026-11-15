import { Image, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Avatar } from "../ui";
import { RidgeCover } from "../brand";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

/** The community cover's real proportion on its detail screen (full width by 240). */
export const COMMUNITY_COVER_ASPECT = 390 / 240;

/**
 * How the community's header will look: the cover (the photo, or the
 * generated ridge when there is none) with the avatar riding its edge.
 */
export function CommunityPreview({
  name,
  coverUri,
  avatarUri,
  seed,
}: {
  name: string;
  coverUri: string | null;
  avatarUri: string | null;
  seed: number;
}) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  return (
    <View accessible accessibilityLabel={coverUri ? t("createCommunity.previewWithPhoto") : t("createCommunity.previewNoPhoto")}>
      <View style={styles.previewCover}>
        {coverUri ? (
          <Image source={{ uri: coverUri }} style={styles.fill} />
        ) : (
          <RidgeCover seed={seed} style={styles.fill} />
        )}
      </View>
      <View style={styles.previewBody}>
        <View style={styles.previewAvatar}>
          <Avatar name={name} source={avatarUri ? { uri: avatarUri } : null} size={56} shape="community" />
        </View>
        <Text style={styles.previewName} numberOfLines={1}>
          {name}
        </Text>
      </View>
      <Text style={styles.previewCaption}>
        {coverUri ? t("createCommunity.previewWithPhoto") : t("createCommunity.previewNoPhoto")}
      </Text>
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    fill: { width: "100%", height: "100%" },
    previewCover: {
      width: "100%",
      aspectRatio: COMMUNITY_COVER_ASPECT,
      borderRadius: radii.poster,
      overflow: "hidden",
      backgroundColor: c.surfaceMuted,
    },
    previewBody: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: spacing.md,
      marginTop: -28,
      paddingHorizontal: spacing.lg,
    },
    previewAvatar: {
      padding: 4,
      borderRadius: radii.card,
      backgroundColor: c.background,
    },
    previewName: {
      ...textStyles.labelLarge,
      color: c.textPrimary,
      flex: 1,
      paddingBottom: spacing.xs,
    },
    previewCaption: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
      marginTop: spacing.md,
    },
  });
