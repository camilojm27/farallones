import React, { useEffect, useState } from "react";
import { AppState, Linking, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import * as Notifications from "expo-notifications";
import { Button, ScreenHeader, SectionHeader, SkeletonRows, useToast } from "../../../components/ui";
import { LoadErrorState } from "../../../components/LoadErrorState";
import { ToggleRow } from "../../../components/ToggleRow";
import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
} from "../../../hooks/useNotifications";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTabBarClearance } from "../../../hooks/useTabBarClearance";
import type { ThemeTokens } from "../../../theme";
import type { NotificationCategory, NotificationPreferencesUpdate } from "../../../types";
import { spacing } from "../../../constants/spacing";
import { radii } from "../../../constants/radii";
import { textStyles } from "../../../constants/typography";

const CATEGORIES: {
  key: Exclude<NotificationCategory, "community_news">;
  label: string;
  hint: string;
}[] = [
  {
    key: "requests",
    label: "notifications.settings.categories.requests.label",
    hint: "notifications.settings.categories.requests.hint",
  },
  {
    key: "event_changes",
    label: "notifications.settings.categories.event_changes.label",
    hint: "notifications.settings.categories.event_changes.hint",
  },
  {
    key: "reminders",
    label: "notifications.settings.categories.reminders.label",
    hint: "notifications.settings.categories.reminders.hint",
  },
  {
    key: "transport",
    label: "notifications.settings.categories.transport.label",
    hint: "notifications.settings.categories.transport.hint",
  },
  {
    key: "organizer",
    label: "notifications.settings.categories.organizer.label",
    hint: "notifications.settings.categories.organizer.hint",
  },
];

/**
 * Whether the phone itself blocks this app's notifications. Read again each
 * time the app comes back to the foreground, so returning from the system
 * settings updates the notice. Null while unknown or on the web.
 */
function useSystemPushDenied(): boolean | null {
  const [denied, setDenied] = useState<boolean | null>(null);
  useEffect(() => {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return undefined;
    const read = () => {
      Notifications.getPermissionsAsync()
        .then(({ status }) => setDenied(status === "denied"))
        .catch(() => setDenied(null));
    };
    read();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") read();
    });
    return () => sub.remove();
  }, []);
  return denied;
}

/**
 * FARA-26 — what the app may send and how. One switch per kind of notice,
 * each saying what stops arriving. If the phone blocks notifications, that is
 * said first, with the way to the system settings. A failed save reverts the
 * switch (the hook rolls back) and says so in a toast.
 */
export default function NotificationSettingsScreen() {
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const { t } = useTranslation();
  const toast = useToast();
  const prefs = useNotificationPreferences();
  const update = useUpdateNotificationPreferences();
  const systemDenied = useSystemPushDenied();

  const save = (change: NotificationPreferencesUpdate) =>
    update.mutate(change, {
      onError: () => toast.show(t("notifications.settings.saveError")),
    });

  const header = <ScreenHeader back title={t("notifications.settings.title")} size="compact" />;

  if (prefs.isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <SkeletonRows count={5} leading="none" style={styles.section} />
      </SafeAreaView>
    );
  }

  if (!prefs.data) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <LoadErrorState onRetry={() => void prefs.refetch()} />
      </SafeAreaView>
    );
  }

  const { categories, communities } = prefs.data;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: tabBarClearance }}>
        {header}
        <View style={styles.section}>
          {systemDenied && (
            <View style={styles.systemOff} accessibilityRole="alert">
              <Text style={styles.systemOffTitle}>{t("notifications.settings.systemOff.title")}</Text>
              <Text style={styles.systemOffBody}>{t("notifications.settings.systemOff.body")}</Text>
              <Button
                title={t("notifications.settings.systemOff.action")}
                variant="inverse"
                size="medium"
                onPress={() => void Linking.openSettings()}
                style={styles.systemOffAction}
              />
            </View>
          )}
          <Text style={styles.intro}>{t("notifications.settings.intro")}</Text>

          <SectionHeader title={t("notifications.settings.pushSection")} />
          {CATEGORIES
            // FARA-66 — organizer notices only matter to someone in a community.
            .filter(({ key }) => key !== "organizer" || communities.length > 0)
            .map(({ key, label, hint }) => (
              <ToggleRow
                key={key}
                label={t(label)}
                hint={t(hint)}
                value={categories[key]?.push ?? true}
                onChange={(push) => save({ categories: { [key]: { push } } })}
              />
            ))}

          <SectionHeader title={t("notifications.settings.emailSection")} />
          <ToggleRow
            label={t("notifications.settings.eventChangesEmail.label")}
            hint={t("notifications.settings.eventChangesEmail.hint")}
            value={categories.event_changes.email ?? true}
            onChange={(email) => save({ categories: { event_changes: { email } } })}
          />

          <SectionHeader title={t("notifications.settings.newsSection")} />
          <Text style={styles.hint}>
            {communities.length === 0 ? t("notifications.settings.newsEmpty") : t("notifications.settings.newsHint")}
          </Text>
          {communities.length > 0 && (
            <>
              {communities.map((community) => (
                <ToggleRow
                  key={community.id}
                  label={community.name}
                  hint={t("notifications.settings.communityNewsHint")}
                  value={community.news}
                  onChange={(news) => save({ communities: [{ id: community.id, news }] })}
                />
              ))}
              <ToggleRow
                label={t("notifications.settings.categories.community_news.label")}
                hint={t("notifications.settings.categories.community_news.hint")}
                value={categories.community_news.push}
                onChange={(push) => save({ categories: { community_news: { push } } })}
              />
            </>
          )}
          <Text style={styles.footnote}>{t("notifications.settings.historyNote")}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    section: { paddingHorizontal: spacing.screen },
    intro: { ...textStyles.paragraphMedium, color: c.textSecondary },
    hint: { ...textStyles.paragraphSmall, color: c.textSecondary, marginBottom: spacing.sm },
    footnote: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: spacing.xl },
    systemOff: {
      backgroundColor: c.surfaceMuted,
      borderRadius: radii.card,
      padding: spacing.xl,
      gap: spacing.xs,
      marginBottom: spacing.xl,
      alignItems: "flex-start",
    },
    systemOffTitle: { ...textStyles.labelLarge, color: c.textPrimary },
    systemOffBody: { ...textStyles.paragraphSmall, color: c.textPrimary },
    systemOffAction: { marginTop: spacing.md },
  });
