import React, { useCallback, useMemo } from "react";
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, EmptyState, IconButton, ScreenHeader, SectionHeader, SkeletonRows } from "../../../components/ui";
import { LoadErrorState } from "../../../components/LoadErrorState";
import { NotificationRow } from "../../../components/notifications/NotificationRow";
import { inboxSections, notificationWhen, type InboxGroup } from "../../../components/notifications/inbox";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationInbox,
} from "../../../hooks/useNotifications";
import { useTheme } from "../../../hooks/useTheme";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTabBarClearance } from "../../../hooks/useTabBarClearance";
import type { ThemeTokens } from "../../../theme";
import type { AppNotification } from "../../../types";
import { notificationHref } from "../../../utils/notificationLinks";
import { spacing } from "../../../constants/spacing";

const GROUP_TITLES: Record<InboxGroup, string> = {
  today: "notifications.groups.today",
  week: "notifications.groups.week",
  earlier: "notifications.groups.earlier",
};

/**
 * FARA-26 — the inbox. A simple bar with the settings button, "Marcar todo
 * como leído" only while something is unread, and the notices grouped by
 * time. Tapping one marks it read and opens what it is about.
 */
export default function NotificationsScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const inbox = useNotificationInbox();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const items = useMemo(() => inbox.data?.pages.flatMap((p) => p.data) ?? [], [inbox.data]);
  const unreadCount = inbox.data?.pages[0]?.meta.unread_count ?? 0;
  // Recomputed on each fetch; "hace 2 horas" does not need a ticking clock.
  const now = useMemo(() => new Date(), [inbox.dataUpdatedAt, i18n.language]); // eslint-disable-line react-hooks/exhaustive-deps
  const sections = useMemo(() => inboxSections(items, now), [items, now]);

  const open = useCallback(
    (n: AppNotification) => {
      if (!n.read_at) markRead.mutate(n.id);
      const href = notificationHref(n.resource);
      if (href) router.push(href as any);
    },
    [markRead, router],
  );

  const header = (
    <ScreenHeader
      title={t("notifications.title")}
      back
      size="compact"
      style={styles.header}
      actions={
        <IconButton
          icon="settings-outline"
          accessibilityLabel={t("notifications.settings.title")}
          onPress={() => router.push("/notification-settings")}
        />
      }
    />
  );

  const markAll =
    unreadCount > 0 ? (
      <Button
        title={t("notifications.markAllRead")}
        variant="ghost"
        size="small"
        loading={markAllRead.isPending}
        onPress={() => markAllRead.mutate(items[0]?.id)}
        style={styles.markAll}
      />
    ) : null;

  if (inbox.isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <SkeletonRows count={6} style={styles.padded} />
      </SafeAreaView>
    );
  }

  if (inbox.isError && items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <LoadErrorState onRetry={() => void inbox.refetch()} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <SectionList
        sections={sections}
        keyExtractor={(n) => n.id}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <>
            {header}
            {markAll}
          </>
        }
        contentContainerStyle={{ paddingBottom: tabBarClearance }}
        refreshControl={
          <RefreshControl
            refreshing={inbox.isRefetching && !inbox.isFetchingNextPage}
            onRefresh={() => void inbox.refetch()}
            tintColor={c.brand}
          />
        }
        onEndReached={() => {
          if (inbox.hasNextPage && !inbox.isFetchingNextPage) void inbox.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        renderSectionHeader={({ section }) => (
          <SectionHeader title={t(GROUP_TITLES[section.key])} style={styles.padded} />
        )}
        renderSectionFooter={() => <View style={styles.sectionEnd} />}
        ListEmptyComponent={
          <EmptyState
            title={t("notifications.emptyTitle")}
            message={t("notifications.emptyBody")}
            style={styles.padded}
          />
        }
        ListFooterComponent={
          inbox.isFetchingNextPage ? (
            <ActivityIndicator style={styles.footer} color={c.brand} />
          ) : inbox.isFetchNextPageError ? (
            <Button
              title={t("notifications.loadMore")}
              variant="ghost"
              style={styles.footer}
              onPress={() => void inbox.fetchNextPage()}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={styles.padded}>
            <NotificationRow item={item} when={notificationWhen(item.created_at, now)} onPress={() => open(item)} />
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    header: { paddingBottom: spacing.sm },
    padded: { paddingHorizontal: spacing.screen },
    markAll: { alignSelf: "flex-start", marginLeft: spacing.screen - spacing.lg },
    sectionEnd: { height: 1, backgroundColor: c.border, marginHorizontal: spacing.screen },
    footer: { marginVertical: spacing.lg },
  });
