import React from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Button, Divider, ScreenHeader, SectionHeader } from "../../../components/ui";
import { Icon, type IconName } from "../../../components/ui/Icon";
import {
  useNotificationPreferences,
  useUpdateNotificationPreferences,
} from "../../../hooks/useNotifications";
import { useTheme } from "../../../hooks/useTheme";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTabBarClearance } from "../../../hooks/useTabBarClearance";
import type { ThemeTokens } from "../../../theme";
import type { NotificationCategory, NotificationPreferencesUpdate } from "../../../types";
import { spacing } from "../../../constants/spacing";
import { textStyles } from "../../../constants/typography";

const CATEGORIES: {
  key: Exclude<NotificationCategory, "community_news">;
  icon: IconName;
  label: string;
  hint: string;
}[] = [
  {
    key: "requests",
    icon: "checkmark-circle-outline",
    label: "notifications.settings.categories.requests.label",
    hint: "notifications.settings.categories.requests.hint",
  },
  {
    key: "event_changes",
    icon: "calendar-outline",
    label: "notifications.settings.categories.event_changes.label",
    hint: "notifications.settings.categories.event_changes.hint",
  },
  {
    key: "reminders",
    icon: "time-outline",
    label: "notifications.settings.categories.reminders.label",
    hint: "notifications.settings.categories.reminders.hint",
  },
  {
    key: "transport",
    icon: "car-outline",
    label: "notifications.settings.categories.transport.label",
    hint: "notifications.settings.categories.transport.hint",
  },
];

/**
 * FARA-26 — what the app may send and how. These are app preferences, not
 * the phone's notification permission, and none of them hide inbox history.
 */
export default function NotificationSettingsScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
  const { t } = useTranslation();
  const prefs = useNotificationPreferences();
  const update = useUpdateNotificationPreferences();

  const save = (change: NotificationPreferencesUpdate) =>
    update.mutate(change, {
      onError: () => Alert.alert(t("notifications.settings.saveError")),
    });

  const header = <ScreenHeader back title={t("notifications.settings.title")} size="compact" />;

  if (prefs.isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.section}>{header}</View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={c.brand} />
        </View>
      </SafeAreaView>
    );
  }

  if (!prefs.data) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.section}>{header}</View>
        <View style={styles.centered}>
          <Icon name="cloud-offline-outline" size={36} color={c.textSecondary} />
          <Text style={styles.hint}>{t("notifications.settings.loadError")}</Text>
          <Button title={t("notifications.retry")} variant="secondary" onPress={() => void prefs.refetch()} />
        </View>
      </SafeAreaView>
    );
  }

  const { categories, communities } = prefs.data;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: tabBarClearance }}>
        <View style={styles.section}>
          {header}
          <Text style={styles.intro}>{t("notifications.settings.intro")}</Text>

          <SectionHeader title={t("notifications.settings.pushSection")} style={styles.sectionHeader} />
          {CATEGORIES.map(({ key, icon, label, hint }) => (
            <ToggleRow
              key={key}
              icon={icon}
              label={t(label)}
              hint={t(hint)}
              value={categories[key].push}
              onChange={(push) => save({ categories: { [key]: { push } } })}
            />
          ))}

          <SectionHeader title={t("notifications.settings.emailSection")} style={styles.sectionHeader} />
          <ToggleRow
            icon="mail-outline"
            label={t("notifications.settings.eventChangesEmail.label")}
            hint={t("notifications.settings.eventChangesEmail.hint")}
            value={categories.event_changes.email ?? true}
            onChange={(email) => save({ categories: { event_changes: { email } } })}
          />
        </View>

        <Divider variant="thick" style={styles.band} />

        <View style={styles.section}>
          <SectionHeader title={t("notifications.settings.newsSection")} style={styles.sectionHeader} />
          <Text style={styles.hint}>{t("notifications.settings.newsHint")}</Text>
          {communities.length === 0 ? (
            <Text style={styles.empty}>{t("notifications.settings.newsEmpty")}</Text>
          ) : (
            <>
              {communities.map((community) => (
                <ToggleRow
                  key={community.id}
                  icon="megaphone-outline"
                  label={community.name}
                  value={community.news}
                  onChange={(news) => save({ communities: [{ id: community.id, news }] })}
                />
              ))}
              <ToggleRow
                icon="notifications-outline"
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

function ToggleRow({
  icon,
  label,
  hint,
  value,
  onChange,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Icon name={icon} size={20} color={c.textPrimary} />
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: c.brand, false: c.borderStrong }}
        thumbColor={c.surface}
        accessibilityLabel={label}
      />
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    section: { paddingHorizontal: spacing.screen },
    sectionHeader: { marginTop: spacing.lg },
    band: { marginTop: spacing.lg },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.sm, padding: spacing.lg },
    intro: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: spacing.xs },
    hint: { ...textStyles.paragraphSmall, color: c.textSecondary, marginBottom: spacing.sm },
    empty: { ...textStyles.paragraphSmall, color: c.textSecondary, fontStyle: "italic", marginVertical: spacing.sm },
    footnote: { ...textStyles.paragraphXSmall, color: c.textSecondary, marginTop: spacing.lg },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
    rowText: { flex: 1, gap: 2 },
    rowLabel: { ...textStyles.labelSmall, color: c.textPrimary },
    rowHint: { ...textStyles.paragraphXSmall, color: c.textSecondary },
  });
