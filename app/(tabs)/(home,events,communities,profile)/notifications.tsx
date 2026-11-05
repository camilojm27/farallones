import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, IconButton, ScreenHeader } from "../../../components/ui";
import { Icon, type IconName } from "../../../components/ui/Icon";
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
import { formatDateTime } from "../../../utils/formatDate";
import { spacing } from "../../../constants/spacing";
import { textStyles } from "../../../constants/typography";
import { radii } from "../../../constants/radii";

function iconFor(type: string): IconName {
  if (type.startsWith("transport.")) return "car-outline";
  if (type.startsWith("community.")) return "people-outline";
  return "calendar-outline";
}

/** FARA-26 — the user's notification inbox. */
export default function NotificationsScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const { t } = useTranslation();
  const router = useRouter();
  const inbox = useNotificationInbox();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const items = inbox.data?.pages.flatMap((p) => p.data) ?? [];
  const unreadCount = inbox.data?.pages[0]?.meta.unread_count ?? 0;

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
      actions={
        <>
          <IconButton
            icon="settings-outline"
            accessibilityLabel={t("notifications.settings.title")}
            onPress={() => router.push("/notification-settings")}
          />
          {unreadCount > 0 && (
          <Button
            title={t("notifications.markAllRead")}
            variant="ghost"
            size="small"
            loading={markAllRead.isPending}
            onPress={() => markAllRead.mutate(items[0]?.id)}
          />
          )}
        </>
      }
    />
  );

  if (inbox.isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={c.brand} />
        </View>
      </SafeAreaView>
    );
  }

  if (inbox.isError && items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <View style={styles.centered}>
          <Icon name="cloud-offline-outline" size={36} color={c.textSecondary} />
          <Text style={styles.emptyText}>{t("notifications.loadError")}</Text>
          <Button title={t("notifications.retry")} variant="secondary" onPress={() => void inbox.refetch()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <FlatList
        data={items}
        keyExtractor={(n) => n.id}
        ListHeaderComponent={header}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarClearance }]}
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
        ListEmptyComponent={
          <View style={styles.centered}>
            <Icon name="notifications-outline" size={36} color={c.textSecondary} />
            <Text style={styles.emptyTitle}>{t("notifications.emptyTitle")}</Text>
            <Text style={styles.emptyText}>{t("notifications.emptyBody")}</Text>
          </View>
        }
        ListFooterComponent={
          inbox.isFetchingNextPage ? (
            <ActivityIndicator style={styles.footer} color={c.brand} />
          ) : inbox.isFetchNextPageError ? (
            <Button
              title={t("notifications.retry")}
              variant="ghost"
              style={styles.footer}
              onPress={() => void inbox.fetchNextPage()}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => open(item)}
            style={({ pressed }) => [styles.row, !item.read_at && styles.rowUnread, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`${item.read_at ? "" : t("notifications.unreadA11y") + ", "}${item.title}. ${item.body}`}
          >
            <View style={styles.iconWrap}>
              <Icon name={iconFor(item.type)} size={20} color={c.brand} />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, !item.read_at && styles.rowTitleUnread]}>{item.title}</Text>
              <Text style={styles.rowBody}>{item.body}</Text>
              <Text style={styles.rowMeta}>{formatDateTime(item.created_at)}</Text>
            </View>
            {!item.read_at && <View style={styles.unreadDot} />}
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: spacing.lg, flexGrow: 1 },
    centered: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
      paddingVertical: spacing["3xl"],
      paddingHorizontal: spacing.lg,
    },
    emptyTitle: { ...textStyles.labelMedium, color: c.textPrimary, textAlign: "center" },
    emptyText: { ...textStyles.paragraphSmall, color: c.textSecondary, textAlign: "center" },
    footer: { marginVertical: spacing.lg },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.md,
      padding: spacing.md,
      borderRadius: radii.md,
      marginBottom: spacing.sm,
    },
    rowUnread: { backgroundColor: c.brandSubtle },
    pressed: { opacity: 0.7 },
    iconWrap: {
      width: 36,
      height: 36,
      borderRadius: radii.pill,
      backgroundColor: c.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    rowText: { flex: 1, gap: 2 },
    rowTitle: { ...textStyles.paragraphSmall, color: c.textPrimary },
    rowTitleUnread: { ...textStyles.labelSmall, color: c.textPrimary },
    rowBody: { ...textStyles.paragraphSmall, color: c.textSecondary },
    rowMeta: { ...textStyles.paragraphXSmall, color: c.textSecondary },
    unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.highlight, marginTop: spacing.sm },
  });
