import { useState } from "react";
import { Alert, Linking, Platform, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Icon } from "../../../../../components/ui/Icon";
import { Button, ListItem, Notice, SectionHeader, Sheet } from "../../../../../components/ui";
import { Stamp, TicketBar } from "../../../../../components/brand";
import {
  AnswerSheet,
  ConfirmAttendanceSheet,
  ConfirmSheet,
  DetailSkeleton,
  EventDateRow,
  EventPoster,
  FactRow,
  GoingPanel,
  PeopleRow,
  PeopleSheet,
  POSTER_HEIGHT,
  QueuedTicket,
  ReviewAttendeeCard,
  STAMP_HANG,
  STAMP_SIZE,
  PANEL_OVERLAP,
  detailedRoster,
  makeFactStyles,
  pendingReviewAttendees,
  publicRoster,
  statusNote,
  type AnswerStatus,
} from "../../../../../components/event";
import { textStyles } from "../../../../../constants/typography";
import { radii } from "../../../../../constants/radii";
import { spacing } from "../../../../../constants/spacing";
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
import { useCommunity } from "../../../../../hooks/useCommunity";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import { useTheme } from "../../../../../hooks/useTheme";
import { registrationOutcome, spotsLeft, type RegistrationOutcome } from "../../../../../utils/events";
import { formatStampDate, mapsUrl, stampKindFor, ticketBarContent, type TicketAction } from "../../../../../utils/eventPresentation";
import { shareMessage } from "../../../../../utils/share";
import { difficultyLabel } from "../../../../../utils/labels";
import { addEventToCalendar } from "../../../../../utils/calendar";
import type { EventAttendee } from "../../../../../types";
import type { ThemeTokens } from "../../../../../theme";

/**
 * Event detail, a "poster screen" (guide, section 7): the poster, a page panel
 * riding over it with the facts, and the ticket bar floating at the bottom.
 * This screen owns the data and the decisions; the pieces live in
 * components/event.
 */
export default function EventDetailScreen() {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(makeStyles);
  const fact = useThemedStyles(makeFactStyles);
  const { tokens: c } = useTheme();
  const { slug, registered, published } = useLocalSearchParams<{
    slug: string;
    registered?: string;
    published?: string;
  }>();
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const [refreshing, setRefreshing] = useState(false);
  const [organizerMenuOpen, setOrganizerMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [answerOpen, setAnswerOpen] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [review, setReview] = useState<{ attendee: EventAttendee; action: "approve" | "reject" } | null>(null);
  // Set when the viewer arrives right after registering: the stamp drops in once.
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
  // Members-only event seen by a non-member: whether they already asked to join,
  // so coming back from the join screen shows "request sent" instead of the
  // same "join" button.
  const membershipQuery = useCommunity(eventQuery.data?.viewer?.can_register === false ? communitySlug : undefined);
  const cancelEvent = useCancelEvent(slug!, communitySlug);
  const deleteEvent = useDeleteEvent(slug!, communitySlug);
  const reviewAttendee = useReviewEventAttendee(slug!);

  const event = eventQuery.data;
  const attendees = canSeeDetails ? detailedAttendeesQuery.data ?? [] : [];
  const roster = canSeeDetails ? detailedRoster(attendees) : publicRoster(publicAttendeesQuery.data ?? []);
  const canApprove = (attendee: EventAttendee) =>
    (attendee.status !== 'pending_approval' || !!event?.viewer?.can_review_approvals) &&
    (attendee.verification_status !== 'pending_verification' || !!event?.viewer?.can_verify_attendees);
  const canReject = (attendee: EventAttendee) =>
    (attendee.status === 'pending_approval' && !!event?.viewer?.can_review_approvals) ||
    (attendee.verification_status === 'pending_verification' && !!event?.viewer?.can_verify_attendees);
  const pendingReview = pendingReviewAttendees(attendees).filter(canReject);

  const shareEvent = () => {
    if (event?.share_url) {
      void shareMessage(
        t("event.shareMessage", {
          title: event.title,
          date: new Date(event.starts_at).toLocaleDateString(language === "en" ? "en-US" : "es-CO", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
          url: event.share_url,
        }),
      );
    }
  };

  const reg = event?.registration;
  // A cancelled row is a tombstone: the viewer can register again (the backend reuses it).
  const isRegistered = !!reg && reg.status !== "cancelled_by_user";
  const stamp = isRegistered ? stampKindFor(reg) : null;
  const isGoing = stamp === "going";
  const spots = event ? spotsLeft(event) : null;
  // Read from the refetched registration so the notice says what actually happened.
  const outcome = showConfirmation ? registrationOutcome(reg) : null;

  // Only fetch the registration form for users who haven't registered yet: the
  // confirmation sheet lists what the organizers will see, or what is missing.
  const formQuery = useEventRegistrationForm(slug, !!event?.viewer?.can_register && !isRegistered);
  const registerMutation = useRegisterForEvent(slug!);
  const requirements = formQuery.data?.requirements ?? [];
  const pendingFields = requirements.filter((r) => !r.already_satisfied);
  // The form endpoint knows about people already waiting; fall back to the seat count.
  const isFull = formQuery.data ? formQuery.data.capacity_status.would_be_waitlist : spots === 0;
  const joinsWaitlist = isFull && !!event?.allow_waitlist;

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([eventQuery.refetch(), attendeesQuery.refetch()]);
    setRefreshing(false);
  };

  const reportActionError = (error: any) => Alert.alert(t('eventForm.errorTitle'), error?.response?.data?.message ?? t('event.actionError'));

  /** "Asistir": confirm in a sheet. Without the form (still loading or failed), the form screen decides. */
  const handleAttend = () => {
    if (isRegistered || !formQuery.data) {
      router.push(`/event/${slug}/register`);
      return;
    }
    setConfirmOpen(true);
  };

  const confirmRegistration = () => {
    // Something the organizer asks for is missing: the form screen collects it.
    if (pendingFields.length > 0) {
      setConfirmOpen(false);
      router.push(`/event/${slug}/register`);
      return;
    }
    registerMutation.mutate(
      { extra_data: {} },
      {
        onSuccess: () => {
          setConfirmOpen(false);
          setShowConfirmation(true);
        },
        onError: (err) => {
          setConfirmOpen(false);
          reportActionError(err);
        },
      },
    );
  };

  const handleChangeStatus = (status: AnswerStatus) => {
    if (!reg) return;
    updateAttendance.mutate({ attendeeId: reg.id, status }, { onError: reportActionError });
  };

  /** Leave the waitlist or drop a registration still pending approval. */
  const confirmWithdraw = () => {
    if (!reg) return;
    setWithdrawOpen(false);
    updateAttendance.mutate({ attendeeId: reg.id, status: "cancelled_by_user" }, { onError: reportActionError });
  };

  const openAttendeeList = () => router.push(`/event/${slug}/attendees` as any);
  const openTrailMode = () => router.push(`/event/${slug}/trail` as any);
  const openTransport = (mode?: "offer") =>
    router.push(`/event/${slug}/transport${mode ? `?mode=${mode}` : ""}` as any);

  const handleEdit = () => {
    if (communitySlug) {
      router.push(`/community/${communitySlug}/events/new?event=${slug}` as any);
    }
  };

  // Destructive and irreversible: these stay system alerts (guide, section 7).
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

  const confirmReview = () => {
    if (!review) return;
    const { attendee, action } = review;
    setReview(null);
    reviewAttendee.mutate({ attendeeId: attendee.id, action }, { onError: reportActionError });
  };

  const reviewName = (attendee: EventAttendee) =>
    attendee.user ? `${attendee.user.first_name} ${attendee.user.last_name}`.trim() : t("event.thisAttendee");

  if (eventQuery.isLoading) {
    return <DetailSkeleton />;
  }

  if (eventQuery.error || !event) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <Icon name="alert-circle-outline" size={40} color={c.textPrimary} />
        <Text style={styles.errorText}>{t("event.loadError")}</Text>
        <Button title={t("common.back")} variant="secondary" size="medium" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const ticket = ticketBarContent(event, isFull, t, !!membershipQuery.data?.viewer?.pending_join_request);
  const mapsLink = mapsUrl(event.location, Platform.OS);
  const openMaps = mapsLink ? () => void Linking.openURL(mapsLink).catch(() => {}) : null;
  const openVirtual = () => {
    if (event.virtual_url) void Linking.openURL(event.virtual_url).catch(() => {});
  };
  const showMenu = !!(event.viewer?.can_edit || event.viewer?.can_cancel || event.viewer?.can_delete || canSeeDetails);
  const place = event.location?.name ?? null;
  const virtualLink = event.mode !== "in_person" && event.virtual_url ? event.virtual_url : null;
  const queued = isRegistered && (stamp === "waitlist" || stamp === "pending");
  const canAnswer = !!reg && ["going", "maybe", "not_going"].includes(reg.status);

  const onTicketAction = (action: TicketAction) => {
    switch (action) {
      case "attend":
      case "waitlist":
        handleAttend();
        break;
      case "join":
        if (communitySlug) router.push(`/community/${communitySlug}/join`);
        break;
      case "edit":
        handleEdit();
        break;
      case "changeAnswer":
        setAnswerOpen(true);
        break;
    }
  };

  // Room under the content for the floating ticket; this screen has no tab bar.
  const bottomSpace = Math.max(insets.bottom, spacing.lg) + (ticket ? 104 : spacing.xl);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomSpace }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={c.brand} />}
      >
        <EventPoster
          event={event}
          stamped={!!stamp}
          topInset={insets.top}
          onBack={() => router.back()}
          onShare={event.share_url ? shareEvent : undefined}
          onMenu={showMenu ? () => setOrganizerMenuOpen(true) : undefined}
        />

        {isGoing && (
          <GoingPanel
            event={event}
            place={place}
            virtualLink={virtualLink}
            onOpenMaps={openMaps}
            onOpenVirtual={openVirtual}
            onTransport={openTransport}
            onShare={event.share_url ? shareEvent : undefined}
            onAddToCalendar={() => void addEventToCalendar(event)}
            onChangeAnswer={() => setAnswerOpen(true)}
            changing={updateAttendance.isPending}
          />
        )}

        {/* The page panel. After the night panel it starts flush, its corners on Noche. */}
        <View style={isGoing ? styles.onNight : undefined}>
          <View style={[styles.panel, isGoing && styles.panelAfterNight]}>
            {event.status === "cancelled" && <Notice kind="negative" message={t("event.cancelledBanner")} />}
            {event.status === "draft" && <Notice kind="info" message={t("event.draftBanner")} />}

            {showPublished && event.share_url ? (
              <View style={styles.stack}>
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

            {/* The stamp tells "going"; the other outcomes still get their sentence. */}
            {outcome && outcome !== "going" && <Notice kind="info" message={confirmationMessage(outcome, t)} />}

            {reg?.verification_status === "rejected" &&
              (reg.review_note ? (
                <Notice kind="negative" title={t("event.verifyRejected")} message={reg.review_note} />
              ) : (
                <Notice kind="negative" message={t("event.verifyRejected")} />
              ))}
            {reg?.status === "rejected" && <Notice kind="negative" message={statusNote("rejected", t)} />}

            {queued && reg && (
              <QueuedTicket
                registration={reg}
                busy={updateAttendance.isPending}
                onWithdraw={() => setWithdrawOpen(true)}
                onChangeAnswer={canAnswer ? () => setAnswerOpen(true) : undefined}
              />
            )}

            {!isGoing && <EventDateRow startsAt={event.starts_at} endsAt={event.ends_at} />}

            <View>
              {!isGoing && place && (
                <FactRow
                  title={place}
                  detail={t("eventDetail.meetingPoint")}
                  action={openMaps ? { label: t("eventDetail.directions"), onPress: openMaps } : undefined}
                />
              )}
              <PeopleRow event={event} roster={roster} onPress={() => setPeopleOpen(true)} />
              {!isGoing && virtualLink && (
                <FactRow
                  title={t("event.virtualLink")}
                  detail={virtualLink}
                  action={{ label: t("eventDetail.openLink"), onPress: openVirtual }}
                />
              )}
              {event.difficulty && (
                <FactRow title={difficultyLabel(event.difficulty)} detail={t("eventDetail.difficulty")} />
              )}
              {event.equipment && <FactRow title={event.equipment} detail={t("eventDetail.equipment")} />}
              {event.description && (
                <View style={fact.row}>
                  <Text style={fact.title}>{t("event.description")}</Text>
                  <Text style={styles.description}>{event.description}</Text>
                </View>
              )}
              {/* FARA-73 — only people who already see attendee details get the offline list. */}
              {canSeeDetails && event.status !== "cancelled" && !event.has_ended && (
                <FactRow title={t("event.trailMode")} detail={t("event.trailModeHint")} onPress={openTrailMode} chevron />
              )}
              {event.requires_transport && !isGoing && (
                <FactRow
                  title={t("eventDetail.transportTitle")}
                  detail={t("event.transportBanner")}
                  onPress={() => openTransport()}
                  chevron
                />
              )}
            </View>

            {pendingReview.length > 0 && (
              <View>
                <SectionHeader title={t("event.toReview", { count: pendingReview.length })} />
                <View style={styles.stack}>
                  {pendingReview.map((a) => (
                    <ReviewAttendeeCard
                      key={a.id}
                      attendee={a}
                      loading={reviewAttendee.isPending}
                      canApprove={canApprove(a)}
                      canReject={canReject(a)}
                      onApprove={() => setReview({ attendee: a, action: "approve" })}
                      onReject={() => setReview({ attendee: a, action: "reject" })}
                    />
                  ))}
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Drawn last so it sits over both the poster and the panel. */}
        {stamp && (
          <View style={styles.stampSpot} pointerEvents="none">
            <Stamp
              kind={stamp}
              size="detail"
              detail={
                stamp === "going"
                  ? formatStampDate(event.starts_at, language)
                  : stamp === "waitlist" && reg?.waitlist_position
                    ? t("brand.stamp.place", { position: reg.waitlist_position })
                    : undefined
              }
              animate={showConfirmation && stamp === "going"}
            />
          </View>
        )}
      </ScrollView>

      {ticket && (
        <TicketBar title={ticket.title} subtitle={ticket.subtitle} aboveTabBar={false}>
          {ticket.action && ticket.actionLabel ? (
            <Button
              title={ticket.actionLabel}
              onPress={() => onTicketAction(ticket.action)}
              variant={ticket.action === "changeAnswer" || ticket.action === "edit" ? "secondary" : "primary"}
              disabled={ticket.action === "full"}
              loading={ticket.action === "changeAnswer" ? updateAttendance.isPending : false}
            />
          ) : null}
        </TicketBar>
      )}

      <ConfirmAttendanceSheet
        visible={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        startsAt={event.starts_at}
        place={place}
        requirements={requirements}
        joinsWaitlist={joinsWaitlist}
        submitting={registerMutation.isPending}
        onConfirm={confirmRegistration}
        onChangeData={() => {
          setConfirmOpen(false);
          router.push("/(profile)/profile");
        }}
      />

      <AnswerSheet
        visible={answerOpen}
        onClose={() => setAnswerOpen(false)}
        current={reg?.status}
        disabled={updateAttendance.isPending}
        onAnswer={handleChangeStatus}
      />

      <PeopleSheet
        visible={peopleOpen}
        onClose={() => setPeopleOpen(false)}
        roster={roster}
        onOpenFullList={canSeeDetails ? openAttendeeList : undefined}
      />

      <ConfirmSheet
        visible={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        title={reg?.status === "waitlist" ? t("event.leaveWaitlistTitle") : t("event.cancelRegistrationTitle")}
        message={reg?.status === "waitlist" ? t("event.leaveWaitlistMessage") : t("event.cancelRegistrationMessage")}
        confirmLabel={reg?.status === "waitlist" ? t("event.leaveWaitlist") : t("event.cancelRegistration")}
        confirmVariant="danger"
        onConfirm={confirmWithdraw}
      />

      <ConfirmSheet
        visible={!!review}
        onClose={() => setReview(null)}
        title={review?.action === "approve" ? t("event.approveTitle") : t("event.rejectTitle")}
        message={
          review
            ? review.action === "approve"
              ? t("event.approveMessage", { name: reviewName(review.attendee) })
              : t("event.rejectMessage", { name: reviewName(review.attendee) })
            : ""
        }
        confirmLabel={review?.action === "approve" ? t("event.approve") : t("event.reject")}
        confirmVariant={review?.action === "approve" ? "inverse" : "danger"}
        onConfirm={confirmReview}
      />

      <Sheet visible={organizerMenuOpen} onClose={() => setOrganizerMenuOpen(false)} title={t('event.organizerMenu')}>
        {event.viewer?.can_edit && <ListItem leading="create-outline" title={t('event.editEvent')} onPress={() => { setOrganizerMenuOpen(false); handleEdit(); }} />}
        {event.viewer?.can_cancel && event.status !== 'cancelled' && <ListItem leading="close-circle-outline" title={t('event.cancelEventConfirm')} onPress={() => { setOrganizerMenuOpen(false); handleCancelEvent(); }} />}
        {canSeeDetails && <ListItem leading="people-outline" title={t('event.viewAttendeeList')} onPress={() => { setOrganizerMenuOpen(false); openAttendeeList(); }} />}
        {canSeeDetails && <ListItem leading="trail-sign" title={t('event.trailMode')} onPress={() => { setOrganizerMenuOpen(false); openTrailMode(); }} />}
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
    stack: {
      gap: spacing.sm,
    },
    panel: {
      marginTop: -PANEL_OVERLAP,
      backgroundColor: c.background,
      borderTopLeftRadius: radii.sheet,
      borderTopRightRadius: radii.sheet,
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.xl,
      gap: 22,
    },
    onNight: {
      backgroundColor: c.night,
    },
    panelAfterNight: {
      marginTop: 0,
    },
    description: {
      ...textStyles.paragraphMedium,
      fontSize: 15,
      lineHeight: 22,
      color: c.textSecondary,
    },
    stampSpot: {
      position: "absolute",
      top: POSTER_HEIGHT + STAMP_HANG - STAMP_SIZE,
      right: 22,
    },
  });
