import { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Icon } from "../../../components/ui/Icon";
import { Button } from "../../../components/ui";
import { NightHeader } from "../../../components/brand";
import { EventHeroCard, EventHeroSkeleton, EventRow, EventRowSkeleton } from "../../../components/EventCards";
import { LoadErrorState } from "../../../components/LoadErrorState";
import { useFeed } from "../../../hooks/useFeed";
import { useDiscoverEvents } from "../../../hooks/useEvent";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTheme } from "../../../hooks/useTheme";
import { useTabBarClearance } from "../../../hooks/useTabBarClearance";
import { filterEvents, hasLiveRegistration, isOpenToAll, mergeEvents, type EventFilter } from "../../../utils/events";
import { textStyles } from "../../../constants/typography";
import { spacing } from "../../../constants/spacing";
import { radii } from "../../../constants/radii";
import type { ThemeTokens } from "../../../theme";

const FILTERS: { value: EventFilter; labelKey: string }[] = [
  { value: "all", labelKey: "events.filterAll" },
  { value: "open", labelKey: "events.filterOpen" },
  { value: "communities", labelKey: "events.filterCommunities" },
  { value: "registered", labelKey: "events.filterRegistered" },
];

/**
 * Events stand on their own here, next to communities rather than inside
 * them: someone who only wants to go hiking on Saturday finds the open
 * events, sees which ones need no membership, and registers.
 */
export default function EventsScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const clearance = useTabBarClearance();
  const { t } = useTranslation();
  const router = useRouter();

  const feedQuery = useFeed();
  const discoverQuery = useDiscoverEvents();
  const [filter, setFilter] = useState<EventFilter>("all");
  const [search, setSearch] = useState("");

  const communityIds = useMemo(
    () => new Set((feedQuery.data?.communities ?? []).map((community) => community.id)),
    [feedQuery.data],
  );
  const all = useMemo(
    () => mergeEvents(feedQuery.data?.upcoming_events ?? [], discoverQuery.data ?? []),
    [feedQuery.data, discoverQuery.data],
  );
  const results = useMemo(
    () => filterEvents(all, { filter, search, communityIds }),
    [all, filter, search, communityIds],
  );

  // The poster goes to the next open event the viewer hasn't signed up for,
  // only on the unfiltered view: once someone searches, every match is equal.
  const browsing = filter === "all" && search.trim() === "";
  const featured = browsing ? results.find((e) => isOpenToAll(e) && !hasLiveRegistration(e)) : undefined;
  const rest = featured ? results.filter((e) => e.id !== featured.id) : results;

  const loading = feedQuery.isLoading || discoverQuery.isLoading;
  // Only an error when neither query produced anything: one survivor still has events to show.
  const loadFailed = !feedQuery.data && !discoverQuery.data && (feedQuery.isError || discoverQuery.isError);
  const refreshing = feedQuery.isRefetching || discoverQuery.isRefetching;
  const open = (slug: string) => router.push(`/event/${slug}`);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: clearance }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              void feedQuery.refetch();
              void discoverQuery.refetch();
            }}
            tintColor={c.onNightMuted}
          />
        }
      >
        <NightHeader title={t("tabs.events")} subtitle={t("events.subtitle")}>
          {/* A field printed on Noche: raised fill, light ink. */}
          <View style={styles.search}>
            <Icon name="search" size={18} color={c.onNightMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t("events.search")}
              placeholderTextColor={c.onNightMuted}
              selectionColor={c.action}
              style={styles.searchInput}
              returnKeyType="search"
              autoCorrect={false}
              clearButtonMode="while-editing"
              keyboardAppearance="dark"
              accessibilityLabel={t("events.search")}
            />
          </View>
        </NightHeader>

        <View style={styles.content}>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.bleed}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map(({ value, labelKey }) => {
            const active = filter === value;
            return (
              <Pressable
                key={value}
                onPress={() => setFilter(value)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.filter, active && styles.filterActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>{t(labelKey)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading ? (
          <EventsSkeleton />
        ) : loadFailed ? (
          <LoadErrorState
            onRetry={() => {
              void feedQuery.refetch();
              void discoverQuery.refetch();
            }}
          />
        ) : results.length === 0 ? (
          <View style={styles.empty}>
            <Icon name="compass-outline" size={32} color={c.textPrimary} />
            <Text style={styles.emptyText}>
              {all.length === 0 ? t("events.empty") : t("events.emptyFilter")}
            </Text>
            {!browsing && (
              <Button
                title={t("events.clearFilters")}
                variant="secondary"
                size="small"
                onPress={() => {
                  setFilter("all");
                  setSearch("");
                }}
              />
            )}
          </View>
        ) : (
          <>
            {featured && (
              <>
                <Text style={styles.section}>{t("events.featured")}</Text>
                <EventHeroCard event={featured} onPress={() => open(featured.slug)} />
              </>
            )}
            {rest.length > 0 && (
              <>
                <Text style={styles.section}>{t("events.list")}</Text>
                {rest.map((event) => (
                  <EventRow key={event.id} event={event} onPress={() => open(event.slug)} />
                ))}
              </>
            )}
          </>
        )}
        </View>
      </ScrollView>
    </View>
  );
}

function EventsSkeleton() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View>
      <View style={styles.skeletonHero}>
        <EventHeroSkeleton />
      </View>
      {[0, 1, 2].map((i) => (
        <EventRowSkeleton key={i} />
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
    content: {
      paddingHorizontal: spacing.screen,
    },
    search: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      height: 52,
      paddingHorizontal: spacing.lg,
      borderRadius: radii.pill,
      backgroundColor: c.nightRaised,
    },
    searchInput: {
      flex: 1,
      ...textStyles.paragraphMedium,
      fontSize: 17,
      color: c.onNight,
      paddingVertical: 0,
    },
    bleed: {
      marginHorizontal: -spacing.screen,
      marginTop: spacing.lg,
    },
    filters: {
      gap: spacing.sm,
      paddingHorizontal: spacing.screen,
    },
    filter: {
      height: 44,
      justifyContent: "center",
      paddingHorizontal: spacing.lg,
      borderRadius: radii.pill,
      borderWidth: 1.5,
      borderColor: c.borderStrong,
    },
    filterActive: {
      backgroundColor: c.inverseSurface,
      borderColor: c.inverseSurface,
    },
    filterText: {
      ...textStyles.labelSmall,
      color: c.textPrimary,
    },
    filterTextActive: {
      color: c.onInverseSurface,
    },
    section: {
      ...textStyles.labelLarge,
      color: c.textPrimary,
      marginTop: spacing.xl,
      marginBottom: spacing.md,
    },
    empty: {
      alignItems: "center",
      gap: spacing.md,
      paddingVertical: spacing["3xl"],
    },
    emptyText: {
      ...textStyles.paragraphMedium,
      color: c.textSecondary,
      textAlign: "center",
    },
    skeletonHero: {
      marginTop: spacing.xl,
      marginBottom: spacing.lg,
    },
  });
