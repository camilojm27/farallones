import { useState } from "react";
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Avatar, Button, ConfirmSheet, EmptyState, ScreenHeader, Sheet, SkeletonRows, useToast } from "../../../../../components/ui";
import { SeatTicks } from "../../../../../components/brand";
import { ExtraDataList } from "../../../../../components/ExtraDataList";
import { LoadErrorState } from "../../../../../components/LoadErrorState";
import { ReviewAttendeeCard } from "../../../../../components/event/ReviewAttendeeCard";
import { pendingReviewAttendees } from "../../../../../components/event/roster";
import { useEvent, useEventAttendeeDetails, useReviewEventAttendee } from "../../../../../hooks/useEvent";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import { useTheme } from "../../../../../hooks/useTheme";
import { dialable } from "../../../../../utils/extraData";
import { textStyles } from "../../../../../constants/typography";
import { spacing } from "../../../../../constants/spacing";
import { findCountry } from "../../../../../constants/countries";
import type { EventAttendee } from "../../../../../types";
import type { ThemeTokens } from "../../../../../theme";

export default function EventAttendeesScreen() {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const toast = useToast();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const eventQuery = useEvent(slug);
  const event = eventQuery.data;
  const canSee = !!event?.viewer?.can_see_attendee_details;
  const attendeesQuery = useEventAttendeeDetails(slug, canSee);
  const review = useReviewEventAttendee(slug!);
  const [selected, setSelected] = useState<EventAttendee>();
  const [rejecting, setRejecting] = useState<EventAttendee>();
  const attendees = attendeesQuery.data ?? [];
  const pending = pendingReviewAttendees(attendees);
  const pendingIds = new Set(pending.map((attendee) => attendee.id));
  const canApprove = (a: EventAttendee) => (a.status !== "pending_approval" || !!event?.viewer?.can_review_approvals) && (a.verification_status !== "pending_verification" || !!event?.viewer?.can_verify_attendees);
  const canReject = (a: EventAttendee) => (a.status === "pending_approval" && !!event?.viewer?.can_review_approvals) || (a.verification_status === "pending_verification" && !!event?.viewer?.can_verify_attendees);
  const act = (attendee: EventAttendee, action: "approve" | "reject") => review.mutate({ attendeeId: attendee.id, action }, {
    onSuccess: () => toast.show(t("attendees.reviewSaved")),
    onError: (err: any) => toast.show(err?.response?.data?.message ?? t("attendees.reviewError")),
  });
  const refresh = () => { void eventQuery.refetch(); if (canSee) void attendeesQuery.refetch(); };
  const openContact = async (url: string) => {
    try { await Linking.openURL(url); } catch { setSelected(undefined); toast.show(t("attendees.contactError")); }
  };
  const name = (a: EventAttendee) => a.user ? `${a.user.first_name} ${a.user.last_name}`.trim() : t("event.userFallback");
  const phone = selected?.user?.phone_number;
  const countryPrefix = findCountry(selected?.user?.country_code)?.dial_code ?? "";
  const rawNumber = phone ? dialable(phone) : "";
  const number = rawNumber && !rawNumber.startsWith("+") && countryPrefix
    ? rawNumber.startsWith(countryPrefix.slice(1)) ? `+${rawNumber}` : `${countryPrefix}${rawNumber}`
    : rawNumber;
  return <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
    <ScreenHeader back title={t("attendees.title")} subtitle={event?.title} size="compact" />
    {eventQuery.isLoading || (canSee && attendeesQuery.isLoading) ? <SkeletonRows style={styles.content} /> : eventQuery.isError || !event || (canSee && attendeesQuery.isError) ?
      <LoadErrorState onRetry={refresh} /> : !canSee ? <EmptyState style={styles.content} title={t("attendees.gateNoPermission")} /> :
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={eventQuery.isRefetching || attendeesQuery.isRefetching} onRefresh={refresh} tintColor={c.brand} />}>
        <Text style={styles.summary}>{event.capacity == null ? t("attendees.count", { count: event.attendee_count }) : t("attendees.capacityCount", { count: event.attendee_count, capacity: event.capacity })}</Text>
        <SeatTicks taken={event.attendee_count} capacity={event.capacity} />
        {!!event.waitlist_count && <Text style={styles.meta}>{t("attendees.waitlistCount", { count: event.waitlist_count })}</Text>}
        {!attendees.length && <EmptyState title={t("attendees.empty")} actionLabel={t("attendees.retry")} onAction={refresh} />}
        {!!pending.length && <View style={styles.group}>
          <Text style={styles.section} accessibilityRole="header">{t("attendees.groupReview", { count: pending.length })}</Text>
          {pending.map((attendee) => <ReviewAttendeeCard key={attendee.id} attendee={attendee} loading={review.isPending} canApprove={canApprove(attendee)} canReject={canReject(attendee)} onApprove={() => act(attendee, "approve")} onReject={() => setRejecting(attendee)} />)}
        </View>}
        {([['going', 'attendees.groupGoing'], ['maybe', 'attendees.groupMaybe'], ['waitlist', 'attendees.groupWaitlist']] as const).map(([status, key]) => {
          const rows = attendees.filter((a) => a.status === status && !pendingIds.has(a.id));
          return rows.length ? <View key={status} style={styles.group}>
            <Text style={styles.section} accessibilityRole="header">{t(key, { count: rows.length })}</Text>
            {rows.map((a) => <Pressable key={a.id} accessibilityRole="button" style={styles.row} onPress={() => setSelected(a)}>
              <Avatar name={name(a)} size={44} />
              <View style={styles.info}><Text style={styles.name}>{name(a)}</Text><Text style={styles.meta}>{a.user?.phone_number || a.user?.email || t("attendees.noContact")}</Text></View>
            </Pressable>)}
          </View> : null;
        })}
      </ScrollView>}
    <Sheet visible={!!selected} onClose={() => setSelected(undefined)} title={selected ? name(selected) : ""}>
      <View style={styles.group}>
        <ExtraDataList data={selected?.extra_data} />
        {phone && <>
          <Button title={t("extraData.call")} variant="secondary" onPress={() => openContact(`tel:${number}`)} />
          <Button title={t("attendees.whatsapp")} variant="secondary" onPress={() => openContact(`https://wa.me/${number.replace(/\D/g, "")}`)} />
        </>}
        {selected?.user?.email && <Button title={t("attendees.mail")} variant="secondary" onPress={() => openContact(`mailto:${encodeURIComponent(selected.user!.email!)}`)} />}
      </View>
    </Sheet>
    <ConfirmSheet visible={!!rejecting} onClose={() => setRejecting(undefined)} title={t("attendees.rejectTitle")} message={t("attendees.rejectMessage", { name: rejecting ? name(rejecting) : "" })} confirmLabel={t("event.reject")} confirmVariant="inverse" onConfirm={() => { if (rejecting) act(rejecting, "reject"); setRejecting(undefined); }} />
  </SafeAreaView>;
}
const makeStyles = (c: ThemeTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background },
  content: { paddingHorizontal: spacing.screen, paddingBottom: spacing["3xl"], gap: spacing.md },
  summary: { ...textStyles.paragraphMedium, color: c.textPrimary },
  section: { ...textStyles.labelLarge, color: c.textPrimary, marginTop: spacing.lg },
  group: { gap: spacing.md, paddingBottom: spacing.lg },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, minHeight: 48, borderBottomWidth: 1, borderBottomColor: c.border },
  info: { flex: 1, gap: spacing.xs },
  name: { ...textStyles.labelMedium, color: c.textPrimary },
  meta: { ...textStyles.paragraphSmall, color: c.textSecondary },
});
