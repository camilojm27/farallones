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
import { colors } from "../../../constants/Colors";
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

import type { EventAttendee, VerificationStatus } from "../../../types";

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("es-CO", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
}

function formatEndTime(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  return d.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    going: "Asistiendo",
    maybe: "Quizás",
    not_going: "No asistiré",
    pending_approval: "Pendiente de aprobación",
    waitlist: "En lista de espera",
  };
  return map[status] ?? status;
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

function verificationLabel(v: VerificationStatus): string {
  return v === "pending_verification"
    ? "Esperando verificación del organizador"
    : "Verificación rechazada";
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
  const { slug, registered, pending } = useLocalSearchParams<{
    slug: string;
    registered?: string;
    pending?: string;
  }>();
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
      "Cancelar evento",
      "El evento quedará marcado como cancelado para todos los asistentes. ¿Continuar?",
      [
        { text: "Volver", style: "cancel" },
        { text: "Cancelar evento", style: "destructive", onPress: () => cancelEvent.mutate() },
      ],
    );
  };

  const handleDeleteEvent = () => {
    Alert.alert("Eliminar evento", "Esta acción no se puede deshacer.", [
      { text: "Volver", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: () => deleteEvent.mutate(undefined, { onSuccess: () => router.back() }),
      },
    ]);
  };

  const handleOrganizerMenu = () => {
    if (!event) return;
    const buttons: { text: string; style?: "cancel" | "destructive"; onPress?: () => void }[] = [
      { text: "Editar evento", onPress: handleEdit },
    ];
    if (event.status !== "cancelled") {
      buttons.push({ text: "Cancelar evento", onPress: handleCancelEvent });
    }
    buttons.push({ text: "Eliminar evento", style: "destructive", onPress: handleDeleteEvent });
    buttons.push({ text: "Cerrar", style: "cancel" });
    Alert.alert("Acciones del evento", undefined, buttons);
  };

  const handleReviewAttendee = (attendee: EventAttendee, action: "approve" | "reject") => {
    const name = attendee.user
      ? `${attendee.user.first_name} ${attendee.user.last_name}`.trim()
      : "este asistente";
    const isApprove = action === "approve";

    Alert.alert(
      isApprove ? "Aprobar inscripción" : "Rechazar inscripción",
      isApprove
        ? `¿Aprobar la inscripción de ${name}?`
        : `¿Rechazar la inscripción de ${name}?`,
      [
        { text: "Volver", style: "cancel" },
        {
          text: isApprove ? "Aprobar" : "Rechazar",
          style: isApprove ? "default" : "destructive",
          onPress: () => reviewAttendee.mutate({ attendeeId: attendee.id, action }),
        },
      ],
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <ActivityIndicator size="large" color={colors.mountainPurple} />
      </SafeAreaView>
    );
  }

  if (error || !event) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.gray} />
        <Text style={styles.errorText}>No se pudo cargar el evento</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>Volver</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.mountainPurple} />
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
            <Ionicons name="chevron-back" size={22} color={colors.white} />
          </TouchableOpacity>

          {event.viewer?.can_edit && (
            <TouchableOpacity style={styles.menuButton} onPress={handleOrganizerMenu}>
              <Ionicons name="ellipsis-horizontal" size={22} color={colors.white} />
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
              <Ionicons name="close-circle" size={18} color={colors.adventureCoral} />
              <Text style={styles.cancelledBannerText}>Este evento fue cancelado.</Text>
            </View>
          )}
          {event.status === "draft" && (
            <View style={styles.draftBanner}>
              <Ionicons name="create-outline" size={18} color={colors.gray} />
              <Text style={styles.draftBannerText}>
                Este evento es un borrador. Publícalo desde “Editar evento”.
              </Text>
            </View>
          )}

          {showConfirmation && (
            <View style={styles.confirmationBox}>
              <Ionicons name="checkmark-circle" size={20} color={colors.trailGreen} />
              <Text style={styles.confirmationText}>
                {pending === "1" || reg?.verification_status === "pending_verification"
                  ? "¡Listo! Tu inscripción quedó registrada y está pendiente de verificación del organizador."
                  : "¡Listo! Tu inscripción quedó confirmada."}
              </Text>
            </View>
          )}

          {(reg?.verification_status === "pending_verification" || reg?.verification_status === "rejected") && (
            <View style={[styles.verificationBox, reg.verification_status === "pending_verification" ? styles.verificationPending : styles.verificationRejected]}>
              <Ionicons
                name={reg.verification_status === "pending_verification" ? "time-outline" : "close-circle-outline"}
                size={18}
                color={reg.verification_status === "pending_verification" ? colors.dawnYellow : colors.adventureCoral}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.verificationTitle, { color: reg.verification_status === "pending_verification" ? colors.dawnYellow : colors.adventureCoral }]}>
                  {verificationLabel(reg.verification_status)}
                </Text>
                {reg.verification_status === "pending_verification" && (
                  <Text style={styles.verificationDesc}>
                    El organizador está revisando tus datos. Esto puede tomar hasta 24 horas.
                  </Text>
                )}
                {reg.verification_status === "rejected" && reg.review_note && (
                  <Text style={styles.verificationDesc}>{reg.review_note}</Text>
                )}
              </View>
            </View>
          )}

          {reg?.status && (
            <View style={styles.statusRow}>
              <Text style={styles.statusRowLabel}>Tu estado:</Text>
              <Badge label={statusLabel(reg.status)} variant={statusVariant(reg.status)} />
            </View>
          )}

          <View style={styles.infoSection}>
            <InfoRow icon="calendar-outline" label="Fecha" value={formatDate(event.starts_at)} />
            <InfoRow
              icon="time-outline"
              label="Hora"
              value={`${formatTime(event.starts_at)}${formatEndTime(event.ends_at) ? ` — ${formatEndTime(event.ends_at)}` : ""}`}
            />
            {event.location?.name && (
              <InfoRow icon="location-outline" label="Ubicación" value={event.location.name} />
            )}
            {event.mode !== "in_person" && event.virtual_url && (
              <InfoRow icon="link-outline" label="Enlace virtual" value={event.virtual_url} />
            )}
            <InfoRow
              icon="people-outline"
              label="Asistentes"
              value={
                event.capacity
                  ? `${event.attendee_count} / ${event.capacity}`
                  : `${event.attendee_count}`
              }
            />
          </View>

          {event.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Descripción</Text>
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
                <Ionicons name="car-outline" size={18} color={colors.mountainPurple} />
                <Text style={styles.transportText}>Coordina o busca transporte para este evento</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.mountainPurple} />
              </TouchableOpacity>
            </View>
          )}

          {pendingReview.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Por revisar ({pendingReview.length})</Text>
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
              <Text style={styles.sectionTitle}>
                Asistentes ({visible.length})
              </Text>
              {visible.map((a) => (
                <View key={a.id} style={styles.attendeeRow}>
                  <Avatar name={a.user?.first_name ? `${a.user.first_name} ${a.user.last_name}` : undefined} size={32} />
                  <Text style={styles.attendeeName}>
                    {a.user ? `${a.user.first_name} ${a.user.last_name}` : "Usuario"}
                  </Text>
                  {a.user === null && (
                    <Badge label={statusLabel(a.status)} variant={statusVariant(a.status)} />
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
          <Text style={styles.bottomNote}>Este evento fue cancelado.</Text>
        ) : event.status === "draft" ? (
          <Button title="Editar / publicar" onPress={handleEdit} variant="primary" style={styles.attendButton} />
        ) : !isRegistered ? (
          <Animated.View style={heartbeat.animatedStyle}>
            <Button
              title="Asistir"
              onPress={handleAttend}
              variant="primary"
              loading={registerMutation.isPending}
              style={styles.attendButton}
            />
          </Animated.View>
        ) : canChangeStatus ? (
          <>
            <Text style={styles.bottomBarLabel}>¿Vas a ir?</Text>
            <StatusSegment
              current={reg!.status}
              onChange={handleChangeStatus}
              loading={updateAttendance.isPending}
            />
          </>
        ) : (
          <Text style={styles.bottomNote}>{statusNote(reg!.status)}</Text>
        )}
      </View>
    </View>
  );
}

function statusNote(status: string): string {
  const map: Record<string, string> = {
    pending_approval: "Tu inscripción está pendiente de aprobación del organizador.",
    waitlist: "Estás en lista de espera. Te avisaremos si se libera un cupo.",
    rejected: "Tu inscripción fue rechazada.",
  };
  return map[status] ?? "Estado gestionado por el organizador.";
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
  const name = attendee.user
    ? `${attendee.user.first_name} ${attendee.user.last_name}`.trim()
    : "Usuario";
  const reason =
    attendee.status === "pending_approval"
      ? "Pendiente por aprobación"
      : "Pendiente de verificación";

  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeader}>
        <Avatar name={name} size={34} />
        <View style={styles.reviewInfo}>
          <Text style={styles.reviewName}>{name || "Usuario"}</Text>
          {attendee.user?.email ? (
            <Text style={styles.reviewMeta}>{attendee.user.email}</Text>
          ) : null}
        </View>
      </View>
      <Badge label={reason} variant="warning" />
      {attendee.extra_data && Object.keys(attendee.extra_data).length > 0 ? (
        <Text style={styles.reviewMeta}>
          Aportó {Object.keys(attendee.extra_data).length} dato(s) adicionales.
        </Text>
      ) : null}
      <View style={styles.reviewActions}>
        <TouchableOpacity
          style={[styles.reviewButton, styles.reviewReject]}
          onPress={onReject}
          disabled={loading}
        >
          <Text style={styles.reviewRejectText}>Rechazar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.reviewButton, styles.reviewApprove]}
          onPress={onApprove}
          disabled={loading}
        >
          <Text style={styles.reviewApproveText}>Aprobar</Text>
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
  const options: { value: "going" | "maybe" | "not_going"; label: string }[] = [
    { value: "going", label: "Asistiré" },
    { value: "maybe", label: "Quizás" },
    { value: "not_going", label: "No iré" },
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
  return (
    <View style={infoStyles.row}>
      <Ionicons name={icon} size={16} color={colors.gray} style={infoStyles.icon} />
      <View style={infoStyles.content}>
        <Text style={infoStyles.label}>{label}</Text>
        <Text style={infoStyles.value}>{value}</Text>
      </View>
    </View>
  );
}

const infoStyles = StyleSheet.create({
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
    color: colors.gray,
    fontWeight: typography.weights.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  value: {
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
    fontWeight: typography.weights.medium,
    lineHeight: 20,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mistWhite,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.mistWhite,
    gap: spacing.md,
  },
  errorText: {
    fontSize: typography.sizes.sm,
    color: colors.gray,
  },
  backLink: {
    fontSize: typography.sizes.sm,
    color: colors.mountainPurple,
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
    backgroundColor: colors.mountainPurple,
  },
  heroGradient: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  backButton: {
    position: "absolute",
    top: 56,
    left: spacing.lg,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.3)",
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
    backgroundColor: "rgba(0,0,0,0.3)",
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
    backgroundColor: "rgba(255, 107, 107, 0.1)",
    borderLeftWidth: 3,
    borderLeftColor: colors.adventureCoral,
  },
  cancelledBannerText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.adventureCoral,
    fontWeight: typography.weights.semibold,
  },
  draftBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
    backgroundColor: "rgba(0,0,0,0.05)",
  },
  draftBannerText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.gray,
  },
  statusRowLabel: {
    fontSize: typography.sizes.sm,
    color: colors.gray,
    fontWeight: typography.weights.medium,
  },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.mistWhite,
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
    backgroundColor: colors.mountainPurple,
  },
  segmentText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.rockGray,
  },
  segmentTextActive: {
    color: colors.white,
  },
  bottomBarLabel: {
    fontSize: typography.sizes.xs,
    color: colors.gray,
    fontWeight: typography.weights.medium,
    marginBottom: spacing.sm,
  },
  bottomNote: {
    fontSize: typography.sizes.sm,
    color: colors.gray,
    textAlign: "center",
    paddingVertical: spacing.sm,
    lineHeight: 20,
  },
  heroTitle: {
    fontSize: typography.sizes["2xl"],
    fontWeight: typography.weights.bold,
    color: colors.white,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  heroCommunity: {
    fontSize: typography.sizes.sm,
    color: "rgba(255,255,255,0.85)",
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
    backgroundColor: "rgba(90, 140, 111, 0.1)",
    borderLeftWidth: 3,
    borderLeftColor: colors.trailGreen,
  },
  confirmationText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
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
    backgroundColor: "rgba(245, 184, 0, 0.08)",
    borderLeftColor: colors.dawnYellow,
  },
  verificationRejected: {
    backgroundColor: "rgba(255, 107, 107, 0.08)",
    borderLeftColor: colors.adventureCoral,
  },
  verificationTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    marginBottom: 2,
  },
  verificationDesc: {
    fontSize: typography.sizes.xs,
    color: colors.rockGray,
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
    color: colors.mountainPurple,
    fontWeight: typography.weights.medium,
    textDecorationLine: "underline",
  },
  cancelLink: {
    fontSize: typography.sizes.xs,
    color: colors.adventureCoral,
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
    color: colors.gray,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
    lineHeight: 22,
  },
  transportBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: "rgba(107, 76, 154, 0.08)",
    padding: spacing.md,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: colors.mountainPurple,
  },
  transportText: {
    fontSize: typography.sizes.xs,
    color: colors.mountainPurple,
    fontWeight: typography.weights.medium,
    flex: 1,
  },
  reviewCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lightGray,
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
    color: colors.rockGray,
    fontWeight: typography.weights.semibold,
  },
  reviewMeta: {
    fontSize: typography.sizes.xs,
    color: colors.gray,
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
    backgroundColor: "rgba(255, 107, 107, 0.1)",
  },
  reviewApprove: {
    backgroundColor: colors.mountainPurple,
  },
  reviewRejectText: {
    fontSize: typography.sizes.sm,
    color: colors.adventureCoral,
    fontWeight: typography.weights.semibold,
  },
  reviewApproveText: {
    fontSize: typography.sizes.sm,
    color: colors.white,
    fontWeight: typography.weights.semibold,
  },
  attendeeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  attendeeName: {
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
    fontWeight: typography.weights.medium,
    flex: 1,
  },
  bottomBar: {
    padding: spacing.lg,
    paddingBottom: spacing["2xl"],
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.lightGray,
  },
  attendButton: {
    paddingVertical: 12,
  },
});
