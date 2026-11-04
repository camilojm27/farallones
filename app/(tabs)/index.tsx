import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import React, { useContext } from "react";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { spacing } from "../../constants/spacing";
import { textStyles } from "../../constants/typography";
import { radii } from "../../constants/radii";
import { Badge, Avatar, Button, Card, IconButton, SectionHeader } from "../../components/ui";
import { Ionicons } from "@expo/vector-icons";
import { useFeed } from "../../hooks/useFeed";
import i18n from "../../i18n";
import type { Community, EventDetail } from "../../types";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";
import { useTabBarClearance } from "../../hooks/useTabBarClearance";

function formatEventDate(iso: string): string {
  const tag = i18n.language === "en" ? "en-US" : "es-CO";
  return new Date(iso).toLocaleDateString(tag, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Home() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const router = useRouter();
  const feedQuery = useFeed();

  const feed = feedQuery.data;
  const communities = feed?.communities ?? [];
  const upcoming = feed?.upcoming_events ?? [];
  const discover = feed?.discover ?? [];
  const isLoading = feedQuery.isLoading;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: tabBarClearance }]}
        refreshControl={
          <RefreshControl
            refreshing={feedQuery.isRefetching}
            onRefresh={() => {
              void feedQuery.refetch();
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
              accessibilityLabel={t("home.notifications")}
              onPress={() => {}}
            />
            <View style={styles.dot} pointerEvents="none" />
          </View>
        </View>

        {isLoading ? (
          <FeedSkeleton />
        ) : (
          <>
            <SectionHeader title={t("home.yourCommunities")} />
            {communities.length === 0 ? (
              <EmptyCard
                icon="people-outline"
                text={t("home.noCommunities")}
                ctaLabel={t("home.exploreCommunities")}
                onPress={() => router.push("/(tabs)/communities")}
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
                    onPress={() => router.push(`/(community)/${community.slug}`)}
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

            <SectionHeader title={t("home.upcomingEvents")} />
            {upcoming.length === 0 ? (
              <EmptyCard
                icon="calendar-outline"
                text={t("home.noUpcoming")}
                ctaLabel={t("home.discoverEvents")}
                onPress={() => router.push("/(tabs)/communities")}
              />
            ) : (
              upcoming.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onPress={() => router.push(`/(event)/${event.slug}`)}
                />
              ))
            )}

            {discover.length > 0 && (
              <>
                <SectionHeader title={t("home.discover")} />
                {discover.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onPress={() => router.push(`/(event)/${event.slug}`)}
                  />
                ))}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Base's media card: a full-width image with soft corners, then the copy set
 * directly on the page — no frame, no shadow.
 */
function EventCard({ event, onPress }: { event: EventDetail; onPress: () => void }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const registered = event.registration;
  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
    >
      {event.cover_image_url ? (
        <Image source={{ uri: event.cover_image_url }} style={styles.cardImage} />
      ) : (
        <View style={styles.cardImagePlaceholder}>
          <Ionicons name="image-outline" size={32} color={c.textMuted} />
        </View>
      )}
      {registered && (
        <View style={styles.cardRegisteredBadge}>
          <Badge label={t("home.registered")} variant="highlight" />
        </View>
      )}
      <View style={styles.cardBody}>
        <Text style={styles.cardEyebrow} numberOfLines={1}>
          {event.community?.name ?? t("home.eventFallback")}
        </Text>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {event.title}
        </Text>
        <Text style={styles.cardMeta} numberOfLines={1}>
          {formatEventDate(event.starts_at)}
          {"  ·  "}
          {event.capacity
            ? t("home.attendeesCapacity", { count: event.attendee_count, capacity: event.capacity })
            : t("home.attendeesCount", { count: event.attendee_count })}
        </Text>
      </View>
    </Pressable>
  );
}

function EmptyCard({
  icon,
  text,
  ctaLabel,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  text: string;
  ctaLabel: string;
  onPress: () => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <Card variant="filled" style={styles.emptyCard}>
      <Ionicons name={icon} size={28} color={c.textPrimary} />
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
    dot: {
      position: "absolute",
      top: 9,
      right: 10,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: c.highlight,
      borderWidth: 1.5,
      borderColor: c.surfaceMuted,
    },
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
    card: {
      marginBottom: spacing.xl,
    },
    cardImage: {
      width: "100%",
      aspectRatio: 16 / 9,
      borderRadius: radii.md,
      resizeMode: "cover",
      backgroundColor: c.surfaceMuted,
    },
    cardImagePlaceholder: {
      width: "100%",
      aspectRatio: 16 / 9,
      borderRadius: radii.md,
      backgroundColor: c.surfaceMuted,
      justifyContent: "center",
      alignItems: "center",
    },
    cardRegisteredBadge: {
      position: "absolute",
      top: spacing.md,
      left: spacing.md,
    },
    cardBody: {
      paddingTop: spacing.md,
      gap: 2,
    },
    cardEyebrow: {
      ...textStyles.labelXSmall,
      color: c.brand,
    },
    cardTitle: {
      ...textStyles.labelLarge,
      color: c.textPrimary,
    },
    cardMeta: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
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
