import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import React, { useContext } from "react";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { spacing } from "../../constants/spacing";
import { typography } from "../../constants/typography";
import { Badge, Avatar, Button } from "../../components/ui";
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
    <ScrollView
      style={styles.container}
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
        <View style={styles.headerLeft}>
          <Avatar name={`${user?.first_name} ${user?.last_name}`} size={28} />
          <View style={styles.headerText}>
            <Text style={styles.greeting}>{user?.first_name || t("home.greetingFallback")}</Text>
            <Text style={styles.subtitle}>{t("home.subtitle")}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.notificationBtn}>
          <Ionicons name="notifications-outline" size={18} color={c.textPrimary} />
          <View style={styles.dot} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <FeedSkeleton />
      ) : (
        <>
          <Section title={t("home.yourCommunities")}>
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
              >
                {communities.map((community: Community) => (
                  <TouchableOpacity
                    key={community.id}
                    style={styles.communityChip}
                    activeOpacity={0.7}
                    onPress={() => router.push(`/(community)/${community.slug}`)}
                  >
                    <Avatar
                      name={community.name}
                      source={community.avatar_url ? { uri: community.avatar_url } : null}
                      size={56}
                    />
                    <Text style={styles.communityName} numberOfLines={1}>
                      {community.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </Section>

          <Section title={t("home.upcomingEvents")}>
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
          </Section>

          {discover.length > 0 && (
            <Section title={t("home.discover")}>
              {discover.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onPress={() => router.push(`/(event)/${event.slug}`)}
                />
              ))}
            </Section>
          )}
        </>
      )}
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function EventCard({ event, onPress }: { event: EventDetail; onPress: () => void }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const registered = event.registration;
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      {event.cover_image_url ? (
        <Image source={{ uri: event.cover_image_url }} style={styles.cardImage} />
      ) : (
        <View style={styles.cardImagePlaceholder}>
          <Ionicons name="image-outline" size={32} color={c.border} />
        </View>
      )}
      <View style={styles.cardOverlay}>
        <Badge label={event.community?.name ?? t("home.eventFallback")} variant="purple" />
      </View>
      {registered && (
        <View style={styles.cardRegisteredBadge}>
          <Badge label={t("home.registered")} variant="success" />
        </View>
      )}
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {event.title}
        </Text>
        <View style={styles.metaRow}>
          <Ionicons name="calendar-outline" size={13} color={c.textSecondary} />
          <Text style={styles.cardMeta}>{formatEventDate(event.starts_at)}</Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="people-outline" size={13} color={c.textSecondary} />
          <Text style={styles.cardMeta}>
            {event.capacity
              ? t("home.attendeesCapacity", { count: event.attendee_count, capacity: event.capacity })
              : t("home.attendeesCount", { count: event.attendee_count })}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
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
    <View style={styles.emptyCard}>
      <Ionicons name={icon} size={32} color={c.textSecondary} />
      <Text style={styles.emptyText}>{text}</Text>
      <Button title={ctaLabel} variant="secondary" onPress={onPress} style={styles.emptyCta} />
    </View>
  );
}

function FeedSkeleton() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View>
      <View style={styles.section}>
        <View style={[styles.skeletonBox, styles.skeletonTitle]} />
        <View style={styles.communityRow}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.communitySkeleton}>
              <View style={styles.skeletonAvatar} />
              <View style={[styles.skeletonBox, styles.skeletonChipLabel]} />
            </View>
          ))}
        </View>
      </View>
      <View style={styles.section}>
        <View style={[styles.skeletonBox, styles.skeletonTitle]} />
        {[0, 1].map((i) => (
          <View key={i} style={styles.cardSkeleton} />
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
  scrollContent: {
    padding: spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xl,
    paddingTop: spacing.md,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  headerText: {
    gap: 2,
  },
  greeting: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: c.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
  },
  notificationBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: c.border,
    justifyContent: "center",
    alignItems: "center",
  },
  dot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: c.brand,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.md,
  },
  communityRow: {
    flexDirection: "row",
    gap: spacing.lg,
    paddingVertical: spacing.xs,
  },
  communityChip: {
    alignItems: "center",
    width: 72,
    gap: spacing.xs,
  },
  communityName: {
    fontSize: typography.sizes.xs,
    color: c.textPrimary,
    fontWeight: typography.weights.medium,
    textAlign: "center",
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: 10,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: c.border,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: 160,
    resizeMode: "cover",
  },
  cardImagePlaceholder: {
    width: "100%",
    height: 160,
    backgroundColor: c.border,
    justifyContent: "center",
    alignItems: "center",
  },
  cardOverlay: {
    position: "absolute",
    top: spacing.md,
    left: spacing.md,
  },
  cardRegisteredBadge: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
  },
  cardBody: {
    padding: spacing.md,
    gap: 4,
  },
  cardTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: c.textPrimary,
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  cardMeta: {
    color: c.textSecondary,
    fontSize: typography.sizes.xs,
  },
  emptyCard: {
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: c.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  emptyText: {
    fontSize: typography.sizes.sm,
    color: c.textSecondary,
    fontWeight: typography.weights.medium,
    textAlign: "center",
  },
  emptyCta: {
    marginTop: spacing.sm,
  },
  skeletonBox: {
    backgroundColor: c.border,
    borderRadius: 6,
  },
  skeletonTitle: {
    width: 120,
    height: 12,
    marginBottom: spacing.md,
  },
  communitySkeleton: {
    alignItems: "center",
    gap: spacing.xs,
  },
  skeletonAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: c.border,
  },
  skeletonChipLabel: {
    width: 48,
    height: 10,
  },
  cardSkeleton: {
    height: 220,
    borderRadius: 10,
    backgroundColor: c.border,
    marginBottom: spacing.md,
  },
});
