import { useContext, useMemo, useRef, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../../context/AuthContext";
import { spacing } from "../../../constants/spacing";
import { textStyles } from "../../../constants/typography";
import { radii } from "../../../constants/radii";
import { Button, Card, SectionHeader } from "../../../components/ui";
import { NightHeader } from "../../../components/brand";
import { CommunityStrip, CreateOutingFab, HeaderBell, ReviewsCard } from "../../../components/home/HomePieces";
import { LoadErrorState } from "../../../components/LoadErrorState";
import { EventHeroCard, EventHeroSkeleton, EventRow, EventRowSkeleton, EventTile } from "../../../components/EventCards";
import { useFeed } from "../../../hooks/useFeed";
import { useUnreadNotificationCount } from "../../../hooks/useNotifications";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTheme } from "../../../hooks/useTheme";
import { useTabBarClearance } from "../../../hooks/useTabBarClearance";
import { homeHeadline } from "../../../utils/homeHeadline";
import type { ThemeTokens } from "../../../theme";

/** How far the protagonist poster rides up over the Noche header. */
const POSTER_OVERLAP = 108;

/**
 * "Mis planes" (guide, section 7): a Noche header whose big word answers
 * "when is my next outing?", the protagonist poster riding over its edge,
 * what comes after, your communities, and what is open to everyone.
 */
export default function Home() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const { t, i18n } = useTranslation();
  const { user } = useContext(AuthContext);
  const router = useRouter();
  const feedQuery = useFeed();
  const unreadQuery = useUnreadNotificationCount();
  const unreadCount = unreadQuery.data ?? 0;
  const [fabHidden, setFabHidden] = useState(false);
  const lastY = useRef(0);

  const feed = feedQuery.data;
  const communities = useMemo(() => feed?.communities ?? [], [feed]);
  const upcoming = useMemo(() => feed?.upcoming_events ?? [], [feed]);
  const discover = feed?.discover ?? [];
  const pendingReviews = feed?.pending_reviews ?? [];
  const isLoading = feedQuery.isLoading;
  const loadFailed = feedQuery.isError && !feedQuery.data;
  const ready = !isLoading && !loadFailed;

  const headline = useMemo(
    () => homeHeadline(upcoming, new Date(), t, i18n.language, user?.id),
    [upcoming, t, i18n.language, user?.id],
  );
  const protagonist = ready ? headline.plan?.event ?? null : null;
  const later = protagonist ? upcoming.filter((event) => event.id !== protagonist.id) : upcoming;
  const creatable = communities.filter((community) => community.viewer?.can_create_events);

  const openEvent = (slug: string) => router.push(`/event/${slug}`);
  const openCommunity = (slug: string) => router.push(`/community/${slug}`);

  // Android's create button steps aside while the list scrolls down.
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    if (y > lastY.current + 8 && y > 40) setFabHidden(true);
    else if (y < lastY.current - 8) setFabHidden(false);
    lastY.current = y;
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: tabBarClearance + spacing.xl }}
        onScroll={onScroll}
        scrollEventThrottle={32}
        refreshControl={
          <RefreshControl
            refreshing={feedQuery.isRefetching}
            onRefresh={() => {
              void feedQuery.refetch();
              void unreadQuery.refetch();
            }}
            tintColor={c.onNightMuted}
          />
        }
      >
        <NightHeader
          greeting={t("home.greeting", { name: user?.first_name || t("home.greetingFallback") })}
          title={ready ? headline.word : t("tabs.home")}
          subtitle={ready ? headline.sentence : undefined}
          right={<HeaderBell unread={unreadCount} onPress={() => router.push("/notifications")} />}
          overlap={protagonist ? POSTER_OVERLAP : 0}
        >
          {ready && (
            <ReviewsCard
              reviews={pendingReviews}
              onOpenCommunity={(slug) => router.push(`/community/${slug}/admin`)}
            />
          )}
        </NightHeader>

        <View style={styles.gutter}>
          {isLoading ? (
            <FeedSkeleton />
          ) : loadFailed ? (
            <LoadErrorState onRetry={() => void feedQuery.refetch()} />
          ) : (
            <>
              {protagonist && (
                <View style={styles.protagonist}>
                  <EventHeroCard event={protagonist} onPress={() => openEvent(protagonist.slug)} />
                </View>
              )}

              <SectionHeader title={t("home.later")} />
              {later.length === 0 ? (
                <View style={styles.emptyLine}>
                  <Text style={styles.emptyText}>{protagonist ? t("home.laterEmpty") : t("home.noUpcoming")}</Text>
                  <Button
                    title={t("home.exploreOutings")}
                    variant="secondary"
                    size="small"
                    onPress={() => router.push("/(events)/events")}
                  />
                </View>
              ) : (
                later.map((event, index) => (
                  <EventRow key={event.id} event={event} emphasis={index === 0} onPress={() => openEvent(event.slug)} />
                ))
              )}

              <SectionHeader title={t("home.yourCommunities")} />
              {communities.length === 0 ? (
                <Card variant="filled" style={styles.emptyCard}>
                  <Text style={styles.emptyText}>{t("home.noCommunities")}</Text>
                  <Button
                    title={t("home.exploreCommunities")}
                    variant="secondary"
                    size="small"
                    onPress={() => router.push("/(communities)/communities")}
                  />
                </Card>
              ) : (
                <CommunityStrip
                  communities={communities}
                  onOpen={openCommunity}
                  onJoinOrCreate={() => router.push("/(communities)/communities")}
                />
              )}

              {discover.length > 0 && (
                <>
                  <SectionHeader
                    title={t("home.openToAll")}
                    actionLabel={t("events.seeAll")}
                    onAction={() => router.push("/(events)/events")}
                  />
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
        </View>
      </ScrollView>

      {ready && (
        <CreateOutingFab
          communities={creatable}
          hidden={fabHidden}
          onCreate={(slug) => router.push(`/community/${slug}/events/new` as any)}
        />
      )}
    </View>
  );
}

function FeedSkeleton() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.skeletonHero}>
        <EventHeroSkeleton />
      </View>
      <View style={[styles.skeletonBox, styles.skeletonTitle]} />
      {[0, 1].map((i) => (
        <EventRowSkeleton key={i} />
      ))}
      <View style={[styles.skeletonBox, styles.skeletonTitle]} />
      <View style={styles.communityRow}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.skeletonBox, styles.communitySkeleton]} />
        ))}
      </View>
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    gutter: {
      paddingHorizontal: spacing.screen,
    },
    protagonist: {
      marginTop: -POSTER_OVERLAP,
    },
    bleed: {
      marginHorizontal: -spacing.screen,
    },
    tileRow: {
      flexDirection: "row",
      gap: spacing.md,
      paddingHorizontal: spacing.screen,
    },
    emptyLine: {
      alignItems: "flex-start",
      gap: spacing.md,
      paddingVertical: spacing.sm,
    },
    emptyCard: {
      alignItems: "flex-start",
      gap: spacing.md,
      padding: spacing.xl,
    },
    emptyText: {
      ...textStyles.paragraphMedium,
      color: c.textSecondary,
    },
    skeletonHero: {
      marginTop: spacing.xl,
    },
    skeletonBox: {
      backgroundColor: c.skeleton,
      borderRadius: radii.xs,
    },
    skeletonTitle: {
      width: 140,
      height: 18,
      marginTop: spacing.xl,
      marginBottom: spacing.md,
    },
    communityRow: {
      flexDirection: "row",
      gap: 14,
    },
    communitySkeleton: {
      width: 56,
      height: 56,
      borderRadius: radii.card,
    },
  });
