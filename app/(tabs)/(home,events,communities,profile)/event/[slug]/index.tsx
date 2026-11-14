import { useTabBarClearance } from '../../../../../hooks/useTabBarClearance';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon, type IconName } from "../../../../../components/ui/Icon";
import Animated from "react-native-reanimated";
import { textStyles } from "../../../../../constants/typography";
import { radii } from "../../../../../constants/radii";
import { spacing } from "../../../../../constants/spacing";
import { Badge, Button, Avatar, IconButton, ListItem, Notice, SectionHeader, Sheet } from "../../../../../components/ui";
import {
  useEvent,
  useEventAttendees,
  useEventAttendeeDetails,
  useUpdateAttendance,
  useEventRegistrationForm,
  useRegisterForEvent,
  useCancelEvent,
  useDeleteEvent,
  useReviewEventAttendee,
} from "../../../../../hooks/useEvent";
import { usePulseAnimation } from "../../../../../utils/animations";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import i18n from "../../../../../i18n";
import { attendanceLabel } from "../../../../../utils/labels";
import { isOpenToAll, registrationOutcome, spotsLeft, type RegistrationOutcome } from "../../../../../utils/events";
import { AccessChip, imageScrim } from "../../../../../components/EventCards";

import { shareMessage } from "../../../../../utils/share";
import { ExtraDataList } from "../../../../../components/ExtraDataList";

import type { EventAttendee, PublicEventAttendee } from "../../../../../types";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import { useTheme } from "../../../../../hooks/useTheme";
import type { ThemeTokens } from "../../../../../theme";

function localeTag(): string {
  return i18n.language === "en" ? "en-US" : "es-CO";
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(localeTag(), {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString(localeTag(), { hour: "2-digit", minute: "2-digit" });
}

function formatEndTime(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return d.toLocaleTimeString(localeTag(), { hour: "2-digit", minute: "2-digit" });
}

function statusVariant(status: string): "success" | "warning" | "error" | "default" {
  const map: Record<string, "success" | "warning" | "error" | "default"> = {
    going: "success",
    maybe: "warning",
    pending_approval: "warning",
    waitlist: "warning",
    not_going: "error",
  };
  return map[status] ?? "default";
}

/** One row of the attendees section, whichever roster shape it came from. */
interface RosterRow {
  id: number;
  name: string | null;
  status: string;
}

/** Public roster: "Ana Q." — the backend already limits it to confirmed going/maybe. */
const publicRoster = (attendees: PublicEventAttendee[]): RosterRow[] =>
  attendees.map((a) => ({
    id: a.id,
    name: a.user
      ? [a.user.first_name, a.user.last_initial ? `${a.user.last_initial}.` : null].filter(Boolean).join(" ")
      : null,
    status: a.status,
  }));

/** Reviewers get every live row; the section shows the same confirmed going/maybe set as everyone else. */
const detailedRoster = (attendees: EventAttendee[]): RosterRow[] =>
  attendees
    .filter(
      (a) =>
        (a.status === "going" || a.status === "maybe") &&
        (a.verification_status === "approved" || a.verification_status === null),
    )
    .map((a) => ({
      id: a.id,
      name: a.user ? `${a.user.first_name} ${a.user.last_name}`.trim() : null,
      status: a.status,
    }));

const pendingReviewAttendees = (attendees: EventAttendee[]) =>
  attendees.filter(
    (a) => a.status === "pending_approval" || a.verification_status === "pending_verification",
  );

export default function EventDetailScreen() {
  const tabBarClearance = useTabBarClearance();
  const styles = useThemedStyles(makeStyles);
  const { tokens: c } = useTheme();
  const { slug, registered, published } = useLocalSearchParams<{
    slug: string;
    registered?: string;
    published?: string;
  }>();
  const { t } = useTranslation();
  const [refreshing, setRefreshing] = useState(false);
  const [organizerMenuOpen, setOrganizerMenuOpen] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(registered === "1");
  const [showPublished, setShowPublished] = useState(published === "1");

  const eventQuery = useEvent(slug);
  // The roster's shape depends on the viewer: reviewers get contact details
  // and extra_data, everyone else first name + last initial.
  const canSeeDetails = !!eventQuery.data?.viewer?.can_see_attendee_details;
  const publicAttendeesQuery = useEventAttendees(slug, !!eventQuery.data && !canSeeDetails);
  const detailedAttendeesQuery = useEventAttendeeDetails(slug, canSeeDetails);
  const attendeesQuery = canSeeDetails ? detailedAttendeesQuery : publicAttendeesQuery;
  const updateAttendance = useUpdateAttendance(slug!);
  const communitySlug = eventQuery.data?.community?.slug;
  const cancelEvent = useCancelEvent(slug!, communitySlug);
  const deleteEvent = useDeleteEvent(slug!, communitySlug);
  const reviewAttendee = useReviewEventAttendee(slug!);

  const event = eventQuery.data;
  const attendees = canSeeDetails ? detailedAttendeesQuery.data ?? [] : [];
  const visible = canSeeDetails ? detailedRoster(attendees) : publicRoster(publicAttendeesQuery.data ?? []);
  const canApprove = (attendee: EventAttendee) =>
    (attendee.status !== 'pending_approval' || !!event?.viewer?.can_review_approvals) &&
    (attendee.verification_status !== 'pending_verification' || !!event?.viewer?.can_verify_attendees);
  const canReject = (attendee: EventAttendee) =>
    (attendee.status === 'pending_approval' && !!event?.viewer?.can_review_approvals) ||
    (attendee.verification_status === 'pending_verification' && !!event?.viewer?.can_verify_attendees);
  const pendingReview = pendingReviewAttendees(attendees).filter(canReject);
  const loading = eventQuery.isLoading;
  const error = eventQuery.error;

  const shareEvent = () => {
    if (event?.share_url) {
      void shareMessage(
        t("event.shareMessage", { title: event.title, date: formatDate(event.starts_at), url: event.share_url }),
      );
    }
  };

  const reg = event?.registration;
  // A cancelled row is a tombstone: the viewer can register again (the backend reuses it).
  const isRegistered = !!reg && reg.status !== "cancelled_by_user";
  const spots = event ? spotsLeft(event) : null;
  const canChangeStatus = !!reg && ["going", "maybe", "not_going"].includes(reg.status);
  // Read from the refetched registration so the notice says what actually happened.
  const outcome = showConfirmation ? registrationOutcome(reg) : null;

  // Only fetch the registration form for users who haven't registered yet, so we
  // can decide whether "Asistir" can POST directly or must open the form screen.
  const formQuery = useEventRegistrationForm(slug, !!event?.viewer?.can_register && !isRegistered);
  const registerMutation = useRegisterForEvent(slug!);
  const pendingFields = formQuery.data?.requirements?.filter((r) => !r.already_satisfied) ?? [];
  const canDirectRegister = !!formQuery.data && pendingFields.length === 0;
  // The form endpoint knows about people already waiting; fall back to the seat count.
  const isFull = formQuery.data ? formQuery.data.capacity_status.would_be_waitlist : spots === 0;
  const joinsWaitlist = isFull && !!event?.allow_waitlist;
  const isClosed = isFull && !event?.allow_waitlist;

  // Heartbeat on the primary CTA, per the design guidelines — not on a full event.
  const heartbeat = usePulseAnimation(1.04, 1000);
  const pulses = !isRegistered && !isFull;
  useEffect(() => {
    if (pulses) {
      heartbeat.start();
    } else {
      heartbeat.stop();
    }
  }, [pulses]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([eventQuery.refetch(), attendeesQuery.refetch()]);
    setRefreshing(false);
  };

  const handleAttend = () => {
    if (isRegistered) {
      router.push(`/event/${slug}/register`);
      return;
    }
    // All profile data already covers the requirements → no form needed, POST directly.
    if (canDirectRegister) {
      registerMutation.mutate(
        { extra_data: {} },
        {
          onSuccess: () => setShowConfirmation(true),
          onError: reportActionError,
        },
      );
    } else {
      router.push(`/event/${slug}/register`);
    }
  };

  const reportActionError = (error: any) => Alert.alert(t('eventForm.errorTitle'), error?.response?.data?.message ?? t('event.actionError'));

  const handleChangeStatus = (status: "maybe" | "going" | "not_going") => {
    if (!reg) return;
    updateAttendance.mutate({ attendeeId: reg.id, status }, { onError: reportActionError });
  };

  /** Leave the waitlist or drop a registration still pending approval. */
  const handleWithdraw = () => {
    if (!reg) return;
    const onWaitlist = reg.status === "waitlist";
    Alert.alert(
      onWaitlist ? t("event.leaveWaitlistTitle") : t("event.cancelRegistrationTitle"),
      onWaitlist ? t("event.leaveWaitlistMessage") : t("event.cancelRegistrationMessage"),
      [
        { text: t("common.back"), style: "cancel" },
        {
          text: onWaitlist ? t("event.leaveWaitlist") : t("event.cancelRegistration"),
          style: "destructive",
          onPress: () =>
            updateAttendance.mutate(
              { attendeeId: reg.id, status: "cancelled_by_user" },
              { onError: reportActionError },
            ),
        },
      ],
    );
  };

  const openAttendeeList = () => router.push(`/event/${slug}/attendees` as any);

  const handleEdit = () => {
    if (communitySlug) {
      router.push(`/community/${communitySlug}/events/new?event=${slug}` as any);
    }
  };

  const handleCancelEvent = () => {
    Alert.alert(
      t("event.cancelEventTitle"),
      t("event.cancelEventMessage"),
      [
        { text: t("common.back"), style: "cancel" },
        { text: t("event.cancelEventConfirm"), style: "destructive", onPress: () => cancelEvent.mutate(undefined, { onError: reportActionError }) },
      ],
    );
  };

  const handleDeleteEvent = () => {
    Alert.alert(t("event.deleteEventTitle"), t("event.deleteEventMessage"), [
      { text: t("common.back"), style: "cancel" },
      {
        text: t("event.delete"),
        style: "destructive",
        onPress: () => deleteEvent.mutate(undefined, {
          onSuccess: () => router.dismissTo(communitySlug ? `/community/${communitySlug}` : '/(events)/events'),
          onError: reportActionError,
        }),
      },
    ]);
  };

  const handleReviewAttendee = (attendee: EventAttendee, action: "approve" | "reject") => {
    const name = attendee.user
      ? `${attendee.user.first_name} ${attendee.user.last_name}`.trim()
      : t("event.thisAttendee");
    const isApprove = action === "approve";

    Alert.alert(
      isApprove ? t("event.approveTitle") : t("event.rejectTitle"),
      isApprove
        ? t("event.approveMessage", { name })
        : t("event.rejectMessage", { name }),
      [
        { text: t("common.back"), style: "cancel" },
        {
          text: isApprove ? t("event.approve") : t("event.reject"),
          style: isApprove ? "default" : "destructive",
          onPress: () => reviewAttendee.mutate({ attendeeId: attendee.id, action }, { onError: reportActionError }),
        },
      ],
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <ActivityIndicator size="large" color={c.brand} />
      </SafeAreaView>
    );
  }

  if (error || !event) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <Icon name="alert-circle-outline" size={40} color={c.textPrimary} />
        <Text style={styles.errorText}>{t("event.loadError")}</Text>
        <Button title={t("common.back")} variant="secondary" size="medium" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={c.brand} />
        }
      >
        <View style={styles.hero}>
          {event.cover_image_url ? (
            <Image source={{ uri: event.cover_image_url }} style={styles.heroImage} />
          ) : (
            <View style={styles.heroPlaceholder} />
          )}
          <View style={[StyleSheet.absoluteFill, imageScrim]} pointerEvents="none" />
          <View style={styles.heroCaption}>
            <AccessChip event={event} onImage />
            {event.community && (
              <Text style={styles.heroCommunity} numberOfLines={1}>
                {event.community.name}
              </Text>
            )}
            <Text style={styles.heroTitle} accessibilityRole="header">
              {event.title}
            </Text>
          </View>
          <SafeAreaView style={styles.heroControls} edges={["top"]}>
            <IconButton
              icon="arrow-back"
              variant="onImage"
              onPress={() => router.back()}
              accessibilityLabel={t("common.back")}
            />
            <View style={styles.heroActions}>
              {event.share_url ? (
                <IconButton
                  icon="share-outline"
                  variant="onImage"
                  onPress={shareEvent}
                  accessibilityLabel={t("event.share")}
                />
              ) : null}
              {(event.viewer?.can_edit || event.viewer?.can_cancel || event.viewer?.can_delete || canSeeDetails) && (
                <IconButton
                  icon="ellipsis-horizontal"
                  variant="onImage"
                  onPress={() => setOrganizerMenuOpen(true)}
                  accessibilityLabel={t("common.edit")}
                />
              )}
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.body}>
          {event.status === "cancelled" && (
            <Notice kind="negative" message={t("event.cancelledBanner")} style={styles.notice} />
          )}
          {event.status === "draft" && (
            <Notice kind="info" message={t("event.draftBanner")} style={styles.notice} />
          )}

          {showPublished && event.share_url ? (
            <View style={[styles.notice, { gap: spacing.sm }]}>
              <Notice kind="positive" message={t("event.publishedShare")} />
              <Button
                title={t("event.shareAction")}
                icon="share-outline"
                variant="secondary"
                onPress={() => {
                  setShowPublished(false);
                  shareEvent();
                }}
              />
            </View>
          ) : null}

          {outcome && (
            <Notice
              kind={outcome === "going" ? "positive" : "info"}
              message={confirmationMessage(outcome, t)}
              style={styles.notice}
            />
          )}

          {reg?.verification_status === "pending_verification" && (
            <Notice
              kind="warning"
              title={t("event.verifyPending")}
              message={t("event.verifyPendingDesc")}
              style={styles.notice}
            />
          )}
          {reg?.verification_status === "rejected" && (
            reg.review_note ? (
              <Notice
                kind="negative"
                title={t("event.verifyRejected")}
                message={reg.review_note}
                style={styles.notice}
              />
            ) : (
              <Notice kind="negative" message={t("event.verifyRejected")} style={styles.notice} />
            )
          )}

          {isRegistered && reg?.status && (
            <View style={styles.statusRow}>
              <Text style={styles.statusRowLabel}>{t("event.yourStatus")}</Text>
              <Badge label={attendanceLabel(reg.status)} variant={statusVariant(reg.status)} />
            </View>
          )}

          <View style={styles.infoSection}>
            <InfoRow icon="calendar-outline" label={t("event.date")} value={formatDate(event.starts_at)} />
            <InfoRow
              icon="time-outline"
              label={t("event.time")}
              value={`${formatTime(event.starts_at)}${formatEndTime(event.ends_at) ? ` — ${formatEndTime(event.ends_at)}` : ""}`}
            />
            {event.location?.name && (
              <InfoRow icon="location-outline" label={t("event.location")} value={event.location.name} />
            )}
            {event.mode !== "in_person" && event.virtual_url && (
              <InfoRow icon="link-outline" label={t("event.virtualLink")} value={event.virtual_url} />
            )}
            <InfoRow
              icon="people-outline"
              label={t("event.attendees")}
              value={
                event.capacity
                  ? `${event.attendee_count} / ${event.capacity}`
                  : `${event.attendee_count}`
              }
            />
          </View>

          {event.description && (
            <View style={styles.section}>
              <SectionHeader title={t("event.description")} />
              <Text style={styles.description}>{event.description}</Text>
            </View>
          )}

          {event.requires_transport && (
            <View style={styles.section}>
              <ListItem
                leading="car-outline"
                title={t("event.transportBanner")}
                onPress={() => router.push(`/event/${slug}/transport` as any)}
                style={styles.transportBanner}
              />
            </View>
          )}

          {pendingReview.length > 0 && (
            <View style={styles.section}>
              <SectionHeader title={t("event.toReview", { count: pendingReview.length })} />
              {pendingReview.map((a) => (
                <ReviewAttendeeCard
                  key={a.id}
                  attendee={a}
                  loading={reviewAttendee.isPending}
                  canApprove={canApprove(a)}
                  canReject={canReject(a)}
                  onApprove={() => handleReviewAttendee(a, "approve")}
                  onReject={() => handleReviewAttendee(a, "reject")}
                />
              ))}
            </View>
          )}

          {visible.length > 0 && (
            <View style={styles.section}>
              <SectionHeader
                title={t("event.attendeesCount", { count: visible.length })}
                actionLabel={canSeeDetails ? t("event.seeFullList") : undefined}
                onAction={canSeeDetails ? openAttendeeList : undefined}
              />
              {visible.map((a) => (
                <View key={a.id} style={styles.attendeeRow}>
                  <Avatar name={a.name ?? undefined} size={40} />
                  <Text style={styles.attendeeName}>
                    {a.name ?? t("event.userFallback")}
                  </Text>
                  {a.name === null && (
                    <Badge label={attendanceLabel(a.status)} variant={statusVariant(a.status)} />
                  )}
                </View>
              ))}
            </View>
          )}

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: tabBarClearance }]}>
        {event.status === "cancelled" ? (
          <Text style={styles.bottomNote}>{t("event.cancelledBanner")}</Text>
        ) : event.status === "draft" ? (
          event.viewer?.can_edit ? <Button title={t("event.editPublish")} onPress={handleEdit} variant="primary" style={styles.attendButton} /> : null
        ) : event.has_ended ? (
          <Text style={styles.bottomNote}>{t("event.endedNote")}</Text>
        ) : !isRegistered && event.viewer?.can_register === false ? (
          // Only members can register: say so, and offer the way in.
          <View style={styles.ctaRow}>
            <View style={styles.ctaInfo}>
              <Text style={styles.ctaTitle}>{t("events.membersOnly")}</Text>
              <Text style={styles.ctaHint} numberOfLines={2}>
                {t("events.joinToAttendHint")}
              </Text>
            </View>
            {communitySlug && (
              <Button
                title={t("events.joinCommunity")}
                size="medium"
                onPress={() => router.push(`/community/${communitySlug}/join`)}
              />
            )}
          </View>
        ) : !isRegistered ? (
          <View style={styles.ctaRow}>
            <View style={styles.ctaInfo}>
              <Text style={styles.ctaTitle} numberOfLines={1}>
                {spots === 0
                  ? t("events.full")
                  : spots !== null
                    ? t("events.spotsLeft", { count: spots })
                    : t("events.going", { count: event.attendee_count })}
              </Text>
              <Text style={styles.ctaHint} numberOfLines={2}>
                {isOpenToAll(event) ? t("events.noMembershipNeeded") : event.community?.name}
              </Text>
            </View>
            <Animated.View style={heartbeat.animatedStyle}>
              <Button
                title={isClosed ? t("event.eventFull") : joinsWaitlist ? t("event.joinWaitlist") : t("event.attend")}
                onPress={handleAttend}
                variant="primary"
                size="medium"
                disabled={isClosed}
                loading={registerMutation.isPending}
                style={styles.attendButton}
              />
            </Animated.View>
          </View>
        ) : canChangeStatus ? (
          <>
            <Text style={styles.bottomBarLabel}>{t("event.goingQuestion")}</Text>
            <StatusSegment
              current={reg!.status}
              onChange={handleChangeStatus}
              loading={updateAttendance.isPending}
            />
          </>
        ) : reg!.status === "waitlist" || reg!.status === "pending_approval" ? (
          <View style={styles.queuedRow}>
            <Text style={styles.bottomNote}>{statusNote(reg!.status, t)}</Text>
            <Button
              title={reg!.status === "waitlist" ? t("event.leaveWaitlist") : t("event.cancelRegistration")}
              onPress={handleWithdraw}
              variant="secondary"
              size="medium"
              loading={updateAttendance.isPending}
            />
          </View>
        ) : (
          <Text style={styles.bottomNote}>{statusNote(reg!.status, t)}</Text>
        )}
      </View>
      <Sheet visible={organizerMenuOpen} onClose={() => setOrganizerMenuOpen(false)} title={t('event.organizerMenu')}>
        {event.viewer?.can_edit && <ListItem leading="create-outline" title={t('event.editEvent')} onPress={() => { setOrganizerMenuOpen(false); handleEdit(); }} />}
        {event.viewer?.can_cancel && event.status !== 'cancelled' && <ListItem leading="close-circle-outline" title={t('event.cancelEventConfirm')} onPress={() => { setOrganizerMenuOpen(false); handleCancelEvent(); }} />}
        {canSeeDetails && <ListItem leading="people-outline" title={t('event.viewAttendeeList')} onPress={() => { setOrganizerMenuOpen(false); openAttendeeList(); }} />}
        {event.viewer?.can_delete && <ListItem leading="trash-outline" title={t('event.deleteEventTitle')} onPress={() => { setOrganizerMenuOpen(false); handleDeleteEvent(); }} />}
      </Sheet>
    </View>
  );
}

function confirmationMessage(outcome: RegistrationOutcome, t: TFunction): string {
  const map: Record<RegistrationOutcome, string> = {
    pending_verification: t("event.confirmPending"),
    waitlist: t("event.confirmWaitlist"),
    pending_approval: t("event.confirmPendingApproval"),
    going: t("event.confirmConfirmed"),
  };
  return map[outcome];
}

function statusNote(status: string, t: TFunction): string {
  const map: Record<string, string> = {
    pending_approval: t("event.notePending"),
    waitlist: t("event.noteWaitlist"),
    rejected: t("event.noteRejected"),
  };
  return map[status] ?? t("event.noteDefault");
}

function ReviewAttendeeCard({
  attendee,
  loading,
  onApprove,
  onReject,
  canApprove,
  canReject,
}: {
  attendee: EventAttendee;
  loading: boolean;
  onApprove: () => void;
  onReject: () => void;
  canApprove: boolean;
  canReject: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const name = attendee.user
    ? `${attendee.user.first_name} ${attendee.user.last_name}`.trim()
    : t("event.userFallback");
  const reason =
    attendee.status === "pending_approval"
      ? t("event.reviewPendingApproval")
      : t("event.reviewPendingVerification");

  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <Avatar name={name} size={40} />
        <View style={styles.reviewInfo}>
          <Text style={styles.reviewName}>{name || t("event.userFallback")}</Text>
          {attendee.user?.email ? (
            <Text style={styles.reviewMeta}>{attendee.user.email}</Text>
          ) : null}
        </View>
      </View>
      <Badge label={reason} variant="warning" />
      <ExtraDataList data={attendee.extra_data} />
      <View style={styles.reviewActions}>
        <Button
          title={t("event.reject")}
          variant="secondary"
          size="small"
          style={styles.reviewButton}
          onPress={onReject}
          disabled={loading || !canReject}
        />
        <Button
          title={t("event.approve")}
          size="small"
          style={styles.reviewButton}
          onPress={onApprove}
          disabled={loading || !canApprove}
        />
      </View>
    </View>
  );
}

function StatusSegment({
  current,
  onChange,
  loading,
}: {
  current: string;
  onChange: (status: "maybe" | "going" | "not_going") => void;
  loading: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const options: { value: "going" | "maybe" | "not_going"; label: string }[] = [
    { value: "going", label: t("event.segGoing") },
    { value: "maybe", label: t("event.segMaybe") },
    { value: "not_going", label: t("event.segNotGoing") },
  ];
  return (
    <View style={styles.segment}>
      {options.map((opt) => {
        const active = current === opt.value;
        return (
          <TouchableOpacity
            key={opt.value}
            style={[styles.segmentItem, active && styles.segmentItemActive]}
            onPress={() => !active && onChange(opt.value)}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{opt.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** Base's detail row: an icon on a gray disc, the value, its label beneath. */
function InfoRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  const infoStyles = useThemedStyles(makeInfoStyles);
  const { tokens: c } = useTheme();
  return (
    <View style={infoStyles.row}>
      <View style={infoStyles.icon}>
        <Icon name={icon} size={20} color={c.textPrimary} />
      </View>
      <View style={infoStyles.content}>
        <Text style={infoStyles.value}>{value}</Text>
        <Text style={infoStyles.label}>{label}</Text>
      </View>
    </View>
  );
}

const makeInfoStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingVertical: spacing.sm,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: c.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    gap: 2,
  },
  label: {
    ...textStyles.paragraphSmall,
    color: c.textSecondary,
  },
  value: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
  },
});

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.background,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: c.background,
    gap: spacing.md,
    padding: spacing.xl,
  },
  errorText: {
    ...textStyles.paragraphMedium,
    color: c.textSecondary,
    textAlign: "center",
  },
  scrollContent: {
    paddingBottom: 0,
  },
  // Tall enough that the photo sets the mood before any fact does.
  hero: {
    height: 420,
    backgroundColor: c.surfaceMuted,
  },
  heroCaption: {
    position: "absolute",
    left: spacing.screen,
    right: spacing.screen,
    bottom: spacing.xl,
    gap: spacing.xs,
  },
  heroImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  heroPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: c.brand,
  },
  heroActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  heroControls: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
  },
  body: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.lg,
  },
  heroCommunity: {
    ...textStyles.labelSmall,
    color: c.onImageMuted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: spacing.sm,
  },
  heroTitle: {
    ...textStyles.headingLarge,
    color: c.onImage,
  },
  notice: {
    marginBottom: spacing.md,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
  },
  statusRowLabel: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
  },
  infoSection: {
    paddingVertical: spacing.sm,
  },
  section: {
    marginTop: spacing.sm,
  },
  description: {
    ...textStyles.paragraphMedium,
    color: c.textPrimary,
  },
  transportBanner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: c.border,
    marginTop: spacing.md,
  },
  reviewCard: {
    paddingVertical: spacing.lg,
    gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  reviewInfo: {
    flex: 1,
  },
  reviewName: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
  },
  reviewMeta: {
    ...textStyles.paragraphSmall,
    color: c.textSecondary,
  },
  reviewActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  reviewButton: {
    flex: 1,
  },
  attendeeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 56,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
  },
  attendeeName: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
    flex: 1,
  },
  bottomBar: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    paddingBottom: spacing["2xl"],
    backgroundColor: c.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border,
  },
  bottomBarLabel: {
    ...textStyles.labelSmall,
    color: c.textPrimary,
    marginBottom: spacing.sm,
  },
  bottomNote: {
    ...textStyles.paragraphSmall,
    color: c.textSecondary,
    textAlign: "center",
    paddingVertical: spacing.sm,
  },
  attendButton: {
    minWidth: 140,
  },
  // The action bar: what you get on the left, the action on the right.
  queuedRow: {
    gap: spacing.sm,
  },
  ctaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  ctaInfo: {
    flex: 1,
    gap: 2,
  },
  ctaTitle: {
    ...textStyles.labelLarge,
    color: c.textPrimary,
  },
  ctaHint: {
    ...textStyles.paragraphXSmall,
    color: c.textSecondary,
  },
  // Base's segmented control: a gray track, the chosen segment lifted to the surface.
  segment: {
    flexDirection: "row",
    backgroundColor: c.surfaceMuted,
    borderRadius: radii.sm,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm - 2,
  },
  segmentItemActive: {
    backgroundColor: c.surface,
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentText: {
    ...textStyles.labelSmall,
    color: c.textSecondary,
  },
  segmentTextActive: {
    color: c.textPrimary,
  },
});
