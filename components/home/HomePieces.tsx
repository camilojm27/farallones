import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { Icon } from "../ui/Icon";
import { Avatar, ListItem, Sheet } from "../ui";
import { NightIconButton } from "../brand";
import { fonts, textStyles } from "../../constants/typography";
import { radii } from "../../constants/radii";
import { spacing } from "../../constants/spacing";
import { useTabBarClearance } from "../../hooks/useTabBarClearance";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { combinePendingReviews, pendingReviewSummary, pendingTotal } from "../../utils/pendingReviews";
import type { Community, PendingReview } from "../../types";
import type { ThemeTokens } from "../../theme";

/** The bell on a Noche header, with the unread count in Ají. */
export function HeaderBell({ unread, onPress }: { unread: number; onPress: () => void }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  return (
    <NightIconButton
      icon="notifications-outline"
      accessibilityLabel={unread > 0 ? t("notifications.bellUnreadA11y", { count: unread }) : t("home.notifications")}
      onPress={onPress}
    >
      {unread > 0 && (
        <View style={styles.bellBadge} pointerEvents="none">
          <Text style={styles.bellBadgeText} maxFontSizeMultiplier={1}>
            {unread > 99 ? "99+" : unread}
          </Text>
        </View>
      )}
    </NightIconButton>
  );
}

/**
 * "Por revisar": the one Ají card inside the Home header. The total sits in a
 * Noche disc next to a sentence of what is waiting. With one community it
 * opens that community's admin; with several, a sheet to pick one.
 */
export function ReviewsCard({
  reviews,
  onOpenCommunity,
}: {
  reviews: PendingReview[];
  onOpenCommunity: (slug: string) => void;
}) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [pickerOpen, setPickerOpen] = useState(false);
  const combined = combinePendingReviews(reviews);
  const total = pendingTotal(combined);
  const summary = pendingReviewSummary(combined, t);

  if (reviews.length === 0 || total === 0) return null;

  const open = () => {
    if (reviews.length === 1) onOpenCommunity(reviews[0].community.slug);
    else setPickerOpen(true);
  };

  return (
    <>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${t("home.toReview")}. ${summary}`}
        style={({ pressed }) => [styles.reviews, pressed && styles.reviewsPressed]}
      >
        <View style={styles.reviewsCount}>
          <Text style={styles.reviewsCountText} maxFontSizeMultiplier={1}>
            {total > 99 ? "99+" : total}
          </Text>
        </View>
        <View style={styles.reviewsText}>
          <Text style={styles.reviewsTitle}>{t("home.toReview")}</Text>
          <Text style={styles.reviewsSummary} numberOfLines={2}>
            {summary}
          </Text>
        </View>
        <Icon name="chevron-forward" size={20} color={c.onSpice} />
      </Pressable>

      <Sheet visible={pickerOpen} onClose={() => setPickerOpen(false)} title={t("home.toReview")}>
        {reviews.map((review, index) => (
          <ListItem
            key={review.community.id}
            leading={<Avatar name={review.community.name} size={40} shape="community" />}
            title={review.community.name}
            description={pendingReviewSummary(review, t)}
            divider={index < reviews.length - 1}
            onPress={() => {
              setPickerOpen(false);
              onOpenCommunity(review.community.slug);
            }}
          />
        ))}
        <View style={styles.sheetSpacer} />
      </Sheet>
    </>
  );
}

/** First word of a community's name, for the label under its avatar. */
function shortName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/**
 * "Tus comunidades": community avatars (rounded squares) with a short name
 * under each, and a last tile to join or create one.
 */
export function CommunityStrip({
  communities,
  onOpen,
  onJoinOrCreate,
}: {
  communities: Community[];
  onOpen: (slug: string) => void;
  onJoinOrCreate: () => void;
}) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.strip}>
      {communities.map((community) => (
        <Pressable
          key={community.id}
          onPress={() => onOpen(community.slug)}
          accessibilityRole="button"
          accessibilityLabel={community.name}
          style={({ pressed }) => [styles.communityTile, pressed && styles.tilePressed]}
        >
          <Avatar
            name={community.name}
            source={community.avatar_url ? { uri: community.avatar_url } : null}
            size={56}
            shape="community"
          />
          <Text style={styles.communityName} numberOfLines={1}>
            {shortName(community.name)}
          </Text>
        </Pressable>
      ))}
      <Pressable
        onPress={onJoinOrCreate}
        accessibilityRole="button"
        accessibilityLabel={t("home.joinOrCreate")}
        style={({ pressed }) => [styles.communityTile, pressed && styles.tilePressed]}
      >
        <View style={styles.addTile}>
          <Icon name="add" size={24} color={c.textPrimary} />
        </View>
        <Text style={styles.communityName} numberOfLines={2}>
          {t("home.joinOrCreate")}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

/**
 * Android's extended floating button "Crear salida" (guide, section 8): Alba,
 * corner 18, above the tab bar. It slides away while the list scrolls down.
 * With one community it goes straight to the new-event screen; with several
 * it asks which.
 */
export function CreateOutingFab({
  communities,
  hidden,
  onCreate,
}: {
  communities: Community[];
  hidden: boolean;
  onCreate: (slug: string) => void;
}) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const clearance = useTabBarClearance();
  const [pickerOpen, setPickerOpen] = useState(false);
  const travel = clearance + 80;
  const offset = useSharedValue(hidden ? travel : 0);
  useEffect(() => {
    offset.value = withTiming(hidden ? travel : 0, { duration: 200 });
  }, [hidden, travel, offset]);
  const motion = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));

  if (Platform.OS !== "android" || communities.length === 0) return null;

  const press = () => {
    if (communities.length === 1) onCreate(communities[0].slug);
    else setPickerOpen(true);
  };

  return (
    <>
      <Animated.View style={[styles.fabWrap, { bottom: clearance }, motion]} pointerEvents="box-none">
        <Pressable
          onPress={press}
          accessibilityRole="button"
          accessibilityLabel={t("home.createOuting")}
          android_ripple={{ color: c.actionSubtle }}
          style={styles.fab}
        >
          <Icon name="add" size={24} color={c.onAction} />
          <Text style={styles.fabLabel}>{t("home.createOuting")}</Text>
        </Pressable>
      </Animated.View>

      <Sheet visible={pickerOpen} onClose={() => setPickerOpen(false)} title={t("home.pickCommunity")}>
        {communities.map((community, index) => (
          <ListItem
            key={community.id}
            leading={
              <Avatar
                name={community.name}
                source={community.avatar_url ? { uri: community.avatar_url } : null}
                size={40}
                shape="community"
              />
            }
            title={community.name}
            divider={index < communities.length - 1}
            onPress={() => {
              setPickerOpen(false);
              onCreate(community.slug);
            }}
          />
        ))}
        <View style={styles.sheetSpacer} />
      </Sheet>
    </>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    bellBadge: {
      position: "absolute",
      top: 6,
      right: 6,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: 9,
      backgroundColor: c.spice,
      borderWidth: 2,
      borderColor: c.night,
      alignItems: "center",
      justifyContent: "center",
    },
    bellBadgeText: {
      ...textStyles.labelXSmall,
      fontFamily: fonts.bold,
      fontSize: 10,
      lineHeight: 12,
      color: c.onSpice,
    },

    reviews: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      backgroundColor: c.spice,
      borderRadius: radii.card,
      paddingVertical: 14,
      paddingHorizontal: spacing.lg,
    },
    reviewsPressed: {
      transform: [{ scale: 0.985 }],
    },
    reviewsCount: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: c.night,
      alignItems: "center",
      justifyContent: "center",
    },
    reviewsCountText: {
      fontFamily: fonts.display,
      fontSize: 20,
      lineHeight: 24,
      color: c.onNight,
    },
    reviewsText: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    reviewsTitle: {
      ...textStyles.labelMedium,
      color: c.onSpice,
    },
    reviewsSummary: {
      ...textStyles.paragraphSmall,
      color: c.onSpice,
    },
    sheetSpacer: {
      height: spacing.xl,
    },

    bleed: {
      marginHorizontal: -spacing.screen,
    },
    strip: {
      flexDirection: "row",
      gap: 14,
      paddingHorizontal: spacing.screen,
    },
    communityTile: {
      width: 68,
      alignItems: "center",
      gap: 6,
    },
    tilePressed: {
      transform: [{ scale: 0.95 }],
    },
    communityName: {
      ...textStyles.paragraphXSmall,
      fontSize: 12,
      lineHeight: 15,
      color: c.textSecondary,
      textAlign: "center",
    },
    addTile: {
      width: 56,
      height: 56,
      borderRadius: radii.card,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: c.borderStrong,
      alignItems: "center",
      justifyContent: "center",
    },

    fabWrap: {
      position: "absolute",
      right: spacing.lg,
    },
    fab: {
      height: 56,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingLeft: spacing.lg,
      paddingRight: 20,
      borderRadius: 18,
      backgroundColor: c.action,
      overflow: "hidden",
      elevation: 6,
      shadowColor: c.shadow,
      shadowOpacity: 0.28,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
    },
    fabLabel: {
      ...textStyles.labelMedium,
      color: c.onAction,
    },
  });
