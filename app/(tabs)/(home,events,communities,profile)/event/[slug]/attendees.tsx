import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Avatar, Badge, Button, Icon, ScreenHeader, SectionHeader } from "../../../../../components/ui";
import { ExtraDataList, PhoneLink } from "../../../../../components/ExtraDataList";
import { useEvent, useEventAttendeeDetails } from "../../../../../hooks/useEvent";
import { useTabBarClearance } from "../../../../../hooks/useTabBarClearance";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import { useTheme } from "../../../../../hooks/useTheme";
import { verificationLabel } from "../../../../../utils/labels";
import { textStyles } from "../../../../../constants/typography";
import { spacing } from "../../../../../constants/spacing";
import type { EventAttendee, EventAttendeeStatus } from "../../../../../types";
import type { ThemeTokens } from "../../../../../theme";

/** The roster's groups, in the order an organizer works through them. */
const GROUPS: { status: EventAttendeeStatus; titleKey: string }[] = [
  { status: "going", titleKey: "attendees.groupGoing" },
  { status: "maybe", titleKey: "attendees.groupMaybe" },
  { status: "pending_approval", titleKey: "attendees.groupPendingApproval" },
  { status: "waitlist", titleKey: "attendees.groupWaitlist" },
];

/** Organizer roster: every live registration with contact details and extra data. */
export default function EventAttendeesScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const tabBarClearance = useTabBarClearance();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [refreshing, setRefreshing] = useState(false);

  const eventQuery = useEvent(slug);
  const canSeeDetails = !!eventQuery.data?.viewer?.can_see_attendee_details;
  const attendeesQuery = useEventAttendeeDetails(slug, canSeeDetails);
  const attendees = attendeesQuery.data ?? [];

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([eventQuery.refetch(), canSeeDetails ? attendeesQuery.refetch() : null]);
    setRefreshing(false);
  };

  const header = <ScreenHeader back title={t("attendees.title")} subtitle={eventQuery.data?.title} size="compact" />;

  if (eventQuery.isLoading || (canSeeDetails && attendeesQuery.isLoading)) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={c.brand} />
        </View>
      </SafeAreaView>
    );
  }

  if (eventQuery.error || (canSeeDetails && attendeesQuery.error)) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <View style={styles.centered}>
          <Icon name="alert-circle-outline" size={40} color={c.textSecondary} />
          <Text style={styles.stateText}>{t("attendees.loadError")}</Text>
          <Button title={t("attendees.retry")} variant="secondary" size="medium" onPress={handleRefresh} />
        </View>
      </SafeAreaView>
    );
  }

  if (!canSeeDetails) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <View style={styles.centered}>
          <Icon name="lock-closed-outline" size={40} color={c.textSecondary} />
          <Text style={styles.stateText}>{t("attendees.gateNoPermission")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {header}
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarClearance + spacing.xl }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={c.brand} />}
      >
        {attendees.length === 0 ? (
          <View style={styles.empty}>
            <Icon name="people-outline" size={36} color={c.textSecondary} />
            <Text style={styles.stateText}>{t("attendees.empty")}</Text>
          </View>
        ) : (
          GROUPS.map(({ status, titleKey }) => {
            const rows = attendees.filter((a) => a.status === status);
            if (rows.length === 0) return null;
            return (
              <View key={status}>
                <SectionHeader title={t(titleKey, { count: rows.length })} />
                {rows.map((attendee) => (
                  <AttendeeRow key={attendee.id} attendee={attendee} />
                ))}
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function AttendeeRow({ attendee }: { attendee: EventAttendee }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const user = attendee.user;
  const name = user ? `${user.first_name} ${user.last_name}`.trim() : "";

  return (
    <View style={styles.row}>
      <View style={styles.rowHeader}>
        <Avatar name={name || undefined} size={40} />
        <View style={styles.rowInfo}>
          <Text style={styles.name}>{name || t("event.userFallback")}</Text>
          {user?.email ? <Text style={styles.meta}>{user.email}</Text> : null}
          {user?.phone_number ? <PhoneLink phone={user.phone_number} style={styles.meta} /> : null}
        </View>
        {attendee.verification_status === "pending_verification" && (
          <Badge label={verificationLabel(attendee.verification_status)} variant="warning" />
        )}
      </View>
      <ExtraDataList data={attendee.extra_data} />
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    centered: { flex: 1, justifyContent: "center", alignItems: "center", padding: spacing.xl, gap: spacing.md },
    empty: { alignItems: "center", paddingVertical: spacing["3xl"], gap: spacing.md },
    stateText: { ...textStyles.paragraphMedium, color: c.textSecondary, textAlign: "center" },
    content: { paddingHorizontal: spacing.screen },
    row: {
      paddingVertical: spacing.md,
      gap: spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    rowHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md },
    rowInfo: { flex: 1 },
    name: { ...textStyles.labelMedium, color: c.textPrimary },
    meta: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: 2 },
  });
