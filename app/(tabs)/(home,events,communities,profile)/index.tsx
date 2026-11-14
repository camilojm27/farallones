import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import React, { useContext } from "react";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../../context/AuthContext";
import { spacing } from "../../../constants/spacing";
import { textStyles } from "../../../constants/typography";
import { radii } from "../../../constants/radii";
import { Avatar, Button, Card, IconButton, ListItem, SectionHeader } from "../../../components/ui";
import { Icon, type IconName } from "../../../components/ui/Icon";
import { LoadErrorState } from "../../../components/LoadErrorState";
import { useFeed } from "../../../hooks/useFeed";
import { useUnreadNotificationCount } from "../../../hooks/useNotifications";
import type { Community } from "../../../types";
import { pendingReviewSummary } from "../../../utils/pendingReviews";
import { EventHeroCard, EventRow, EventTile } from "../../../components/EventCards";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTheme } from "../../../hooks/useTheme";
import type { ThemeTokens } from "../../../theme";
import { useTabBarClearance } from "../../../hooks/useTabBarClearance";

export default function Home() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const router = useRouter();
  const feedQuery = useFeed();
  const unreadQuery = useUnreadNotificationCount();
  const unreadCount = unreadQuery.data ?? 0;

  const feed = feedQuery.data;
  const communities = feed?.communities ?? [];
  const upcoming = feed?.upcoming_events ?? [];
  const discover = feed?.discover ?? [];
  const pendingReviews = feed?.pending_reviews ?? [];
  const isLoading = feedQuery.isLoading;
  const loadFailed = feedQuery.isError && !feedQuery.data;
  const openEvent = (slug: string) => router.push(`/event/${slug}`);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarClearance }]}
        refreshControl={
          <RefreshControl
            refreshing={feedQuery.isRefetching}
            onRefresh={() => {
              void feedQuery.refetch();
              void unreadQuery.refetch();
            }}
            tintColor={c.brand}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting} accessibilityRole="header">
              {t("home.greeting", { name: user?.first_name || t("home.greetingFallback") })}
            </Text>
            <Text style={styles.subtitle}>{t("home.subtitle")}</Text>
          </View>
          <View>
            <IconButton
              icon="notifications-outline"
              accessibilityLabel={
                unreadCount > 0
                  ? t("notifications.bellUnreadA11y", { count: unreadCount })
                  : t("home.notifications")
              }
              onPress={() => router.push("/notifications")}
            />
            {unreadCount > 0 && (
              <View style={styles.badge} pointerEvents="none">
                <Text style={styles.badgeText}>{unreadCount > 99 ? "99+" : unreadCount}</Text>
              </View>
            )}
          </View>
        </View>

        {isLoading ? (
          <FeedSkeleton />
        ) : loadFailed ? (
          <LoadErrorState onRetry={() => void feedQuery.refetch()} />
        ) : (
          <>
            {pendingReviews.length > 0 && (
              <>
                <SectionHeader title={t("home.toReview")} />
                {pendingReviews.map((review, index) => (
                  <ListItem
                    key={review.community.id}
                    leading="shield-checkmark-outline"
                    title={review.community.name}
                    description={pendingReviewSummary(review, t)}
                    onPress={() => router.push(`/community/${review.community.slug}/admin`)}
                    divider={index < pendingReviews.length - 1}
                  />
                ))}
              </>
            )}

            <SectionHeader title={t("home.yourCommunities")} />
            {communities.length === 0 ? (
              <EmptyCard
                icon="people-outline"
                text={t("home.noCommunities")}
                ctaLabel={t("home.exploreCommunities")}
                onPress={() => router.push("/(communities)/communities")}
              />
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.communityRow}
                style={styles.bleed}
              >
                {communities.map((community: Community) => (
                  <Pressable
                    key={community.id}
                    style={({ pressed }) => [styles.communityTile, pressed && styles.pressed]}
                    onPress={() => router.push(`/community/${community.slug}`)}
                    accessibilityRole="button"
                  >
                    <Avatar
                      name={community.name}
                      source={community.avatar_url ? { uri: community.avatar_url } : null}
                      size={48}
                    />
                    <Text style={styles.communityName} numberOfLines={2}>
                      {community.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <SectionHeader title={upcoming.length > 0 ? t("home.nextUp") : t("home.upcomingEvents")} />
            {upcoming.length === 0 ? (
              <EmptyCard
                icon="calendar-outline"
                text={t("home.noUpcoming")}
                ctaLabel={t("home.discoverEvents")}
                onPress={() => router.push("/(events)/events")}
              />
            ) : (
              <>
                <EventHeroCard event={upcoming[0]} onPress={() => openEvent(upcoming[0].slug)} />
                {upcoming.slice(1).map((event) => (
                  <EventRow key={event.id} event={event} onPress={() => openEvent(event.slug)} />
                ))}
              </>
            )}

            {discover.length > 0 && (
              <>
                <SectionHeader
                  title={t("home.discover")}
                  actionLabel={t("events.seeAll")}
                  onAction={() => router.push("/(events)/events")}
                />
                <Text style={styles.sectionHint}>{t("home.discoverSubtitle")}</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.bleed}
                  contentContainerStyle={styles.tileRow}
                >
                  {discover.map((event) => (
                    <EventTile key={event.id} event={event} onPress={() => openEvent(event.slug)} />
                  ))}
                </ScrollView>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function EmptyCard({
  icon,
  text,
  ctaLabel,
  onPress,
}: {
  icon: IconName;
  text: string;
  ctaLabel: string;
  onPress: () => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <Card variant="filled" style={styles.emptyCard}>
      <Icon name={icon} size={28} color={c.textPrimary} />
      <Text style={styles.emptyText}>{text}</Text>
      <Button
        title={ctaLabel}
        variant="primary"
        size="small"
        onPress={onPress}
        style={styles.emptyCta}
      />
    </Card>
  );
}

function FeedSkeleton() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View>
      <View style={[styles.skeletonBox, styles.skeletonTitle]} />
      <View style={styles.communityRow}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.skeletonBox, styles.communitySkeleton]} />
        ))}
      </View>
      <View style={[styles.skeletonBox, styles.skeletonTitle]} />
      {[0, 1].map((i) => (
        <View key={i} style={styles.cardSkeletonGroup}>
          <View style={[styles.skeletonBox, styles.cardSkeleton]} />
          <View style={[styles.skeletonBox, styles.skeletonLine]} />
          <View style={[styles.skeletonBox, styles.skeletonLineShort]} />
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    scrollContent: {
      paddingHorizontal: spacing.screen,
    },
    pressed: {
      opacity: 0.8,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: spacing.md,
      paddingTop: spacing.lg,
      marginBottom: spacing.sm,
    },
    headerText: {
      flex: 1,
      gap: spacing.xs,
    },
    greeting: {
      ...textStyles.headingLarge,
      color: c.textPrimary,
    },
    subtitle: {
      ...textStyles.paragraphMedium,
      color: c.textSecondary,
    },
    badge: {
      position: "absolute",
      top: 2,
      right: 2,
      minWidth: 18,
      height: 18,
      paddingHorizontal: 4,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: c.highlight,
      borderWidth: 1.5,
      borderColor: c.surfaceMuted,
    },
    badgeText: { ...textStyles.labelXSmall, fontSize: 10, lineHeight: 12, color: c.onHighlight },
    // Lets the horizontal row run to the screen edges while its first tile
    // still lines up with the gutter.
    bleed: {
      marginHorizontal: -spacing.screen,
    },
    communityRow: {
      flexDirection: "row",
      gap: spacing.sm,
      paddingHorizontal: spacing.screen,
    },
    // Base's shortcut tile: a gray square, artwork top-left, label beneath.
    communityTile: {
      width: 104,
      minHeight: 104,
      padding: spacing.md,
      gap: spacing.sm,
      borderRadius: radii.md,
      backgroundColor: c.surfaceMuted,
    },
    communityName: {
      ...textStyles.labelSmall,
      color: c.textPrimary,
    },
    tileRow: {
      flexDirection: "row",
      gap: spacing.md,
      paddingHorizontal: spacing.screen,
    },
    sectionHint: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
      marginTop: -spacing.xs,
      marginBottom: spacing.md,
    },
    emptyCard: {
      alignItems: "flex-start",
      gap: spacing.sm,
      padding: spacing.xl,
    },
    emptyText: {
      ...textStyles.paragraphMedium,
      color: c.textPrimary,
    },
    emptyCta: {
      marginTop: spacing.sm,
    },
    skeletonBox: {
      backgroundColor: c.skeleton,
      borderRadius: radii.sm,
    },
    skeletonTitle: {
      width: 160,
      height: 20,
      marginTop: spacing.xl,
      marginBottom: spacing.md,
    },
    communitySkeleton: {
      width: 104,
      height: 104,
      borderRadius: radii.md,
    },
    cardSkeletonGroup: {
      marginBottom: spacing.xl,
      gap: spacing.sm,
    },
    cardSkeleton: {
      width: "100%",
      aspectRatio: 16 / 9,
      borderRadius: radii.md,
    },
    skeletonLine: {
      width: "70%",
      height: 16,
    },
    skeletonLineShort: {
      width: "45%",
      height: 12,
    },
  });
