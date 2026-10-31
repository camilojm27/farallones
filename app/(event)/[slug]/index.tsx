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
import { Ionicons } from "@expo/vector-icons";
import Animated from "react-native-reanimated";
import { typography } from "../../../constants/typography";
import { spacing } from "../../../constants/spacing";
import { Badge, Button, Avatar } from "../../../components/ui";
import {
  useEvent,
  useEventAttendees,
  useUpdateAttendance,
  useEventRegistrationForm,
  useRegisterForEvent,
  useCancelEvent,
  useDeleteEvent,
  useReviewEventAttendee,
} from "../../../hooks/useEvent";
import { pulseAnimation } from "../../../utils/animations";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import i18n from "../../../i18n";
import { attendanceLabel } from "../../../utils/labels";

import type { EventAttendee } from "../../../types";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTheme } from "../../../hooks/useTheme";
import type { ThemeTokens } from "../../../theme";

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

const visibleAttendees = (attendees: EventAttendee[]) =>
  attendees.filter(
    (a) => a.verification_status === "approved" || a.verification_status === null,
  );

const pendingReviewAttendees = (attendees: EventAttendee[]) =>
  attendees.filter(
    (a) => a.status === "pending_approval" || a.verification_status === "pending_verification",
  );

export default function EventDetailScreen() {
  const styles = useThemedStyles(makeStyles);
  const { tokens: c } = useTheme();
  const { slug, registered, pending } = useLocalSearchParams<{
    slug: string;
    registered?: string;
    pending?: string;
  }>();
  const { t } = useTranslation();
  const [refreshing, setRefreshing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(registered === "1");

  const eventQuery = useEvent(slug);
  const attendeesQuery = useEventAttendees(slug);
  const updateAttendance = useUpdateAttendance(slug!);
  const communitySlug = eventQuery.data?.community?.slug;
  const cancelEvent = useCancelEvent(slug!, communitySlug);
  const deleteEvent = useDeleteEvent(slug!, communitySlug);
  const reviewAttendee = useReviewEventAttendee(slug!);

  const event = eventQuery.data;
  const attendees = attendeesQuery.data ?? [];
  const visible = visibleAttendees(attendees);
  const pendingReview = event?.viewer?.can_edit ? pendingReviewAttendees(attendees) : [];
  const loading = eventQuery.isLoading;
  const error = eventQuery.error;

  const isRegistered = !!event?.registration;
  const reg = event?.registration;
  const canChangeStatus = !!reg && ["going", "maybe", "not_going"].includes(reg.status);

  // Only fetch the registration form for users who haven't registered yet, so we
  // can decide whether "Asistir" can POST directly or must open the form screen.
  const formQuery = useEventRegistrationForm(slug, !!event && !isRegistered);
  const registerMutation = useRegisterForEvent(slug!);
  const pendingFields = formQuery.data?.requirements?.filter((r) => !r.already_satisfied) ?? [];
  const canDirectRegister = !!formQuery.data && pendingFields.length === 0;

  // Heartbeat on the primary CTA, per the design guidelines.
  const heartbeat = pulseAnimation(1.04, 1000);
  useEffect(() => {
    if (!isRegistered) {
      heartbeat.start();
    } else {
      heartbeat.stop();
    }
  }, [isRegistered]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([eventQuery.refetch(), attendeesQuery.refetch()]);
    setRefreshing(false);
  };

  const handleAttend = () => {
    if (isRegistered) {
      router.push(`/(event)/${slug}/register`);
      return;
    }
    // All profile data already covers the requirements → no form needed, POST directly.
    if (canDirectRegister) {
      registerMutation.mutate(
        { extra_data: {} },
        {
          onSuccess: () => setShowConfirmation(true),
        },
      );
    } else {
      router.push(`/(event)/${slug}/register`);
    }
  };

  const handleChangeStatus = (status: "maybe" | "going" | "not_going") => {
    if (!reg) return;
    updateAttendance.mutate({ attendeeId: reg.id, status });
  };

  const handleEdit = () => {
    if (communitySlug) {
      router.push(`/(community)/${communitySlug}/events/new?event=${slug}` as any);
    }
  };

  const handleCancelEvent = () => {
    Alert.alert(
      t("event.cancelEventTitle"),
      t("event.cancelEventMessage"),
      [
        { text: t("common.back"), style: "cancel" },
        { text: t("event.cancelEventConfirm"), style: "destructive", onPress: () => cancelEvent.mutate() },
      ],
    );
  };

  const handleDeleteEvent = () => {
    Alert.alert(t("event.deleteEventTitle"), t("event.deleteEventMessage"), [
      { text: t("common.back"), style: "cancel" },
      {
        text: t("event.delete"),
        style: "destructive",
        onPress: () => deleteEvent.mutate(undefined, { onSuccess: () => router.back() }),
      },
    ]);
  };

  const handleOrganizerMenu = () => {
    if (!event) return;
    const buttons: { text: string; style?: "cancel" | "destructive"; onPress?: () => void }[] = [
      { text: t("event.editEvent"), onPress: handleEdit },
    ];
    if (event.status !== "cancelled") {
      buttons.push({ text: t("event.cancelEventConfirm"), onPress: handleCancelEvent });
    }
    buttons.push({ text: t("event.deleteEventTitle"), style: "destructive", onPress: handleDeleteEvent });
    buttons.push({ text: t("common.close"), style: "cancel" });
    Alert.alert(t("event.organizerMenu"), undefined, buttons);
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
          onPress: () => reviewAttendee.mutate({ attendeeId: attendee.id, action }),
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
        <Ionicons name="alert-circle-outline" size={48} color={c.textSecondary} />
        <Text style={styles.errorText}>{t("event.loadError")}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>{t("common.back")}</Text>
        </TouchableOpacity>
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
          <View style={styles.heroGradient} />
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={22} color={c.onBrand} />
          </TouchableOpacity>

          {event.viewer?.can_edit && (
            <TouchableOpacity style={styles.menuButton} onPress={handleOrganizerMenu}>
              <Ionicons name="ellipsis-horizontal" size={22} color={c.onBrand} />
            </TouchableOpacity>
          )}

          <View style={styles.heroOverlay}>
            <Text style={styles.heroTitle}>{event.title}</Text>
            {event.community && (
              <Text style={styles.heroCommunity}>{event.community.name}</Text>
            )}
          </View>
        </View>

        <View style={styles.body}>
          {event.status === "cancelled" && (
            <View style={styles.cancelledBanner}>
              <Ionicons name="close-circle" size={18} color={c.dangerText} />
              <Text style={styles.cancelledBannerText}>{t("event.cancelledBanner")}</Text>
            </View>
          )}
          {event.status === "draft" && (
            <View style={styles.draftBanner}>
              <Ionicons name="create-outline" size={18} color={c.textSecondary} />
              <Text style={styles.draftBannerText}>{t("event.draftBanner")}</Text>
            </View>
          )}

          {showConfirmation && (
            <View style={styles.confirmationBox}>
              <Ionicons name="checkmark-circle" size={20} color={c.successText} />
              <Text style={styles.confirmationText}>
                {pending === "1" || reg?.verification_status === "pending_verification"
                  ? t("event.confirmPending")
                  : t("event.confirmConfirmed")}
              </Text>
            </View>
          )}

          {(reg?.verification_status === "pending_verification" || reg?.verification_status === "rejected") && (
            <View style={[styles.verificationBox, reg.verification_status === "pending_verification" ? styles.verificationPending : styles.verificationRejected]}>
              <Ionicons
                name={reg.verification_status === "pending_verification" ? "time-outline" : "close-circle-outline"}
                size={18}
                color={reg.verification_status === "pending_verification" ? c.warningText : c.danger}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.verificationTitle, { color: reg.verification_status === "pending_verification" ? c.warningText : c.danger }]}>
                  {reg.verification_status === "pending_verification" ? t("event.verifyPending") : t("event.verifyRejected")}
                </Text>
                {reg.verification_status === "pending_verification" && (
                  <Text style={styles.verificationDesc}>{t("event.verifyPendingDesc")}</Text>
                )}
                {reg.verification_status === "rejected" && reg.review_note && (
                  <Text style={styles.verificationDesc}>{reg.review_note}</Text>
                )}
              </View>
            </View>
          )}

          {reg?.status && (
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
              <Text style={styles.sectionTitle}>{t("event.description")}</Text>
              <Text style={styles.description}>{event.description}</Text>
            </View>
          )}

          {event.requires_transport && (
            <View style={styles.section}>
              <TouchableOpacity
                style={styles.transportBanner}
                onPress={() => router.push(`/(event)/${slug}/transport` as any)}
                activeOpacity={0.7}
              >
                <Ionicons name="car-outline" size={18} color={c.brand} />
                <Text style={styles.transportText}>{t("event.transportBanner")}</Text>
                <Ionicons name="chevron-forward" size={18} color={c.brand} />
              </TouchableOpacity>
            </View>
          )}

          {pendingReview.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("event.toReview", { count: pendingReview.length })}</Text>
              {pendingReview.map((a) => (
                <ReviewAttendeeCard
                  key={a.id}
                  attendee={a}
                  loading={reviewAttendee.isPending}
                  onApprove={() => handleReviewAttendee(a, "approve")}
                  onReject={() => handleReviewAttendee(a, "reject")}
                />
              ))}
            </View>
          )}

          {visible.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("event.attendeesCount", { count: visible.length })}</Text>
              {visible.map((a) => (
                <View key={a.id} style={styles.attendeeRow}>
                  <Avatar name={a.user?.first_name ? `${a.user.first_name} ${a.user.last_name}` : undefined} size={32} />
                  <Text style={styles.attendeeName}>
                    {a.user ? `${a.user.first_name} ${a.user.last_name}` : t("event.userFallback")}
                  </Text>
                  {a.user === null && (
                    <Badge label={attendanceLabel(a.status)} variant={statusVariant(a.status)} />
                  )}
                </View>
              ))}
            </View>
          )}

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        {event.status === "cancelled" ? (
          <Text style={styles.bottomNote}>{t("event.cancelledBanner")}</Text>
        ) : event.status === "draft" ? (
          <Button title={t("event.editPublish")} onPress={handleEdit} variant="primary" style={styles.attendButton} />
        ) : !isRegistered ? (
          <Animated.View style={heartbeat.animatedStyle}>
            <Button
              title={t("event.attend")}
              onPress={handleAttend}
              variant="primary"
              loading={registerMutation.isPending}
              style={styles.attendButton}
            />
          </Animated.View>
        ) : canChangeStatus ? (
          <>
            <Text style={styles.bottomBarLabel}>{t("event.goingQuestion")}</Text>
            <StatusSegment
              current={reg!.status}
              onChange={handleChangeStatus}
              loading={updateAttendance.isPending}
            />
          </>
        ) : (
          <Text style={styles.bottomNote}>{statusNote(reg!.status, t)}</Text>
        )}
      </View>
    </View>
  );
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
}: {
  attendee: EventAttendee;
  loading: boolean;
  onApprove: () => void;
  onReject: () => void;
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
        <Avatar name={name} size={34} />
        <View style={styles.reviewInfo}>
          <Text style={styles.reviewName}>{name || t("event.userFallback")}</Text>
          {attendee.user?.email ? (
            <Text style={styles.reviewMeta}>{attendee.user.email}</Text>
          ) : null}
        </View>
      </View>
      <Badge label={reason} variant="warning" />
      {attendee.extra_data && Object.keys(attendee.extra_data).length > 0 ? (
        <Text style={styles.reviewMeta}>
          {t("event.reviewExtraData", { count: Object.keys(attendee.extra_data).length })}
        </Text>
      ) : null}
      <View style={styles.reviewActions}>
        <TouchableOpacity
          style={[styles.reviewButton, styles.reviewReject]}
          onPress={onReject}
          disabled={loading}
        >
          <Text style={styles.reviewRejectText}>{t("event.reject")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.reviewButton, styles.reviewApprove]}
          onPress={onApprove}
          disabled={loading}
        >
          <Text style={styles.reviewApproveText}>{t("event.approve")}</Text>
        </TouchableOpacity>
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

function InfoRow({ icon, label, value }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; value: string }) {
  const infoStyles = useThemedStyles(makeInfoStyles);
  const { tokens: c } = useTheme();
  return (
    <View style={infoStyles.row}>
      <Ionicons name={icon} size={16} color={c.textSecondary} style={infoStyles.icon} />
      <View style={infoStyles.content}>
        <Text style={infoStyles.label}>{label}</Text>
        <Text style={infoStyles.value}>{value}</Text>
      </View>
    </View>
  );
}

const makeInfoStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: spacing.md,
  },
  icon: {
    marginTop: 2,
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
  },
  label: {
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
    fontWeight: typography.weights.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  value: {
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
    fontWeight: typography.weights.medium,
    lineHeight: 20,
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
  },
  errorText: {
    fontSize: typography.sizes.sm,
    color: c.textSecondary,
  },
  backLink: {
    fontSize: typography.sizes.sm,
    color: c.brand,
    fontWeight: typography.weights.semibold,
  },
  scrollContent: {
    paddingBottom: 0,
  },
  hero: {
    height: 280,
    position: "relative",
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
  heroGradient: {
    ...StyleSheet.absoluteFill,
    backgroundColor: c.overlayOnImage,
  },
  backButton: {
    position: "absolute",
    top: 56,
    left: spacing.lg,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.overlayOnImage,
    justifyContent: "center",
    alignItems: "center",
  },
  menuButton: {
    position: "absolute",
    top: 56,
    right: spacing.lg,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.overlayOnImage,
    justifyContent: "center",
    alignItems: "center",
  },
  heroOverlay: {
    position: "absolute",
    bottom: spacing.xl,
    left: spacing.xl,
    right: spacing.xl,
  },
  cancelledBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
    backgroundColor: c.dangerSubtle,
    borderLeftWidth: 3,
    borderLeftColor: c.danger,
  },
  cancelledBannerText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: c.dangerText,
    fontWeight: typography.weights.semibold,
  },
  draftBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
    backgroundColor: c.surfaceMuted,
  },
  draftBannerText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: c.textSecondary,
  },
  statusRowLabel: {
    fontSize: typography.sizes.sm,
    color: c.textSecondary,
    fontWeight: typography.weights.medium,
  },
  segment: {
    flexDirection: "row",
    backgroundColor: c.background,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 9,
    alignItems: "center",
  },
  segmentItemActive: {
    backgroundColor: c.brand,
  },
  segmentText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: c.textPrimary,
  },
  segmentTextActive: {
    color: c.onBrand,
  },
  bottomBarLabel: {
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
    fontWeight: typography.weights.medium,
    marginBottom: spacing.sm,
  },
  bottomNote: {
    fontSize: typography.sizes.sm,
    color: c.textSecondary,
    textAlign: "center",
    paddingVertical: spacing.sm,
    lineHeight: 20,
  },
  heroTitle: {
    fontSize: typography.sizes["2xl"],
    fontWeight: typography.weights.bold,
    color: c.onImage,
    textShadowColor: c.scrim,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  heroCommunity: {
    fontSize: typography.sizes.sm,
    color: c.onImageMuted,
    fontWeight: typography.weights.medium,
    marginTop: spacing.xs,
  },
  body: {
    padding: spacing.xl,
  },
  confirmationBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
    backgroundColor: c.successSubtle,
    borderLeftWidth: 3,
    borderLeftColor: c.success,
  },
  confirmationText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
    fontWeight: typography.weights.medium,
    lineHeight: 20,
  },
  verificationBox: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
    borderLeftWidth: 3,
  },
  verificationPending: {
    backgroundColor: c.warningSubtle,
    borderLeftColor: c.highlight,
  },
  verificationRejected: {
    backgroundColor: c.dangerSubtle,
    borderLeftColor: c.danger,
  },
  verificationTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    marginBottom: 2,
  },
  verificationDesc: {
    fontSize: typography.sizes.xs,
    color: c.textPrimary,
    lineHeight: 18,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  changeStatusLink: {
    fontSize: typography.sizes.xs,
    color: c.brand,
    fontWeight: typography.weights.medium,
    textDecorationLine: "underline",
  },
  cancelLink: {
    fontSize: typography.sizes.xs,
    color: c.dangerText,
    fontWeight: typography.weights.medium,
    textDecorationLine: "underline",
  },
  infoSection: {
    marginBottom: spacing.xl,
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
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
    lineHeight: 22,
  },
  transportBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: c.brandSubtle,
    padding: spacing.md,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: c.brand,
  },
  transportText: {
    fontSize: typography.sizes.xs,
    color: c.brand,
    fontWeight: typography.weights.medium,
    flex: 1,
  },
  reviewCard: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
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
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
    fontWeight: typography.weights.semibold,
  },
  reviewMeta: {
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
    lineHeight: 18,
  },
  reviewActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  reviewButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 8,
  },
  reviewReject: {
    backgroundColor: c.dangerSubtle,
  },
  reviewApprove: {
    backgroundColor: c.brand,
  },
  reviewRejectText: {
    fontSize: typography.sizes.sm,
    color: c.dangerText,
    fontWeight: typography.weights.semibold,
  },
  reviewApproveText: {
    fontSize: typography.sizes.sm,
    color: c.onBrand,
    fontWeight: typography.weights.semibold,
  },
  attendeeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  attendeeName: {
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
    fontWeight: typography.weights.medium,
    flex: 1,
  },
  bottomBar: {
    padding: spacing.lg,
    paddingBottom: spacing["2xl"],
    backgroundColor: c.surface,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  attendButton: {
    paddingVertical: 12,
  },
});
