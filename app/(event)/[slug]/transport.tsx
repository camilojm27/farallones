import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Switch,
  Alert,
  RefreshControl,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { typography } from "../../../constants/typography";
import { spacing } from "../../../constants/spacing";
import { Avatar, Button, Sheet } from "../../../components/ui";
import { useEvent } from "../../../hooks/useEvent";
import { useVehicles } from "../../../hooks/useProfile";
import {
  useEventVehicles,
  useOfferVehicle,
  useDeactivateOffer,
  useTakeSeat,
  useApproveSeat,
  useCancelSeat,
} from "../../../hooks/useTransport";
import { vehicleTypeLabel } from "../../../utils/labels";
import type { EventVehicleOffer, EventVehicleSeatInfo, UserVehicle } from "../../../types";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTheme } from "../../../hooks/useTheme";
import type { ThemeTokens } from "../../../theme";

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function formatTime(value: string | null): string | null {
  if (!value) return null;
  const m = /(\d{2}):(\d{2})/.exec(value);
  return m ? `${m[1]}:${m[2]}` : null;
}

export default function TransportScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const eventQuery = useEvent(slug);
  const event = eventQuery.data;

  const isGoing = event?.registration?.status === "going";
  const vehiclesQuery = useEventVehicles(isGoing ? slug : undefined);

  const [role, setRole] = useState<"passenger" | "driver">("passenger");
  const [offerOpen, setOfferOpen] = useState(false);

  const takeSeat = useTakeSeat(slug!);
  const approveSeat = useApproveSeat(slug!);
  const cancelSeat = useCancelSeat(slug!);
  const deactivateOffer = useDeactivateOffer(slug!);

  const offers = useMemo(() => vehiclesQuery.data ?? [], [vehiclesQuery.data]);
  const myOffers = offers.filter((o) => o.is_mine);
  const otherOffers = offers.filter((o) => !o.is_mine);

  const summary = useMemo(() => {
    const drivers = offers.length;
    const confirmedPassengers = offers.reduce((sum, o) => sum + o.seats_confirmed, 0);
    return { withTransport: drivers + confirmedPassengers, total: event?.attendee_count ?? 0 };
  }, [offers, event?.attendee_count]);

  const handleRefresh = () => {
    eventQuery.refetch();
    vehiclesQuery.refetch();
  };

  const handleTakeSeat = (offer: EventVehicleOffer) => {
    takeSeat.mutate(offer.id, {
      onError: (err: any) =>
        Alert.alert(t("transport.takeError"), err?.response?.data?.message ?? t("transport.tryAgain")),
    });
  };

  const handleCancelSeat = (offer: EventVehicleOffer) => {
    if (!offer.my_seat) return;
    cancelSeat.mutate({ offerId: offer.id, seatId: offer.my_seat.id });
  };

  const handleDeactivate = (offer: EventVehicleOffer) => {
    Alert.alert(t("transport.deactivateTitle"), t("transport.deactivateMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("transport.deactivate"), style: "destructive", onPress: () => deactivateOffer.mutate(offer.id) },
    ]);
  };

  const handleApproveSeat = (offer: EventVehicleOffer, seat: EventVehicleSeatInfo) => {
    approveSeat.mutate(
      { offerId: offer.id, seatId: seat.id },
      {
        onError: (err: any) =>
          Alert.alert(t("transport.approveError"), err?.response?.data?.message ?? t("transport.tryAgain")),
      },
    );
  };

  const handleRejectSeat = (offer: EventVehicleOffer, seat: EventVehicleSeatInfo) => {
    const name = `${seat.passenger?.first_name ?? ""} ${seat.passenger?.last_name ?? ""}`.trim() || t("transport.thisPassenger");
    Alert.alert(t("transport.rejectSeatTitle"), t("transport.rejectSeatMessage", { name }), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("transport.reject"),
        style: "destructive",
        onPress: () => cancelSeat.mutate({ offerId: offer.id, seatId: seat.id }),
      },
    ]);
  };

  // ---- gates -------------------------------------------------------------

  if (eventQuery.isLoading) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <ActivityIndicator size="large" color={c.brand} />
      </SafeAreaView>
    );
  }

  if (!event) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <Ionicons name="alert-circle-outline" size={48} color={c.textSecondary} />
        <Text style={styles.gateText}>{t("transport.loadError")}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.link}>{t("common.back")}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const header = (
    <View style={styles.header}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="chevron-back" size={22} color={c.textPrimary} />
      </TouchableOpacity>
      <Text style={styles.headerTitle}>{t("transport.title")}</Text>
      <View style={styles.backButton} />
    </View>
  );

  if (!event.requires_transport) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <View style={styles.centered}>
          <Ionicons name="car-outline" size={44} color={c.textSecondary} />
          <Text style={styles.gateText}>{t("transport.noTransport")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!isGoing) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <View style={styles.centered}>
          <Ionicons name="ticket-outline" size={44} color={c.textSecondary} />
          <Text style={styles.gateText}>{t("transport.mustConfirm")}</Text>
          <Button title={t("transport.viewEvent")} variant="primary" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {header}
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={vehiclesQuery.isFetching}
            onRefresh={handleRefresh}
            tintColor={c.brand}
          />
        }
      >
        {/* Summary */}
        <View style={styles.summaryCard}>
          <Ionicons name="people-outline" size={20} color={c.brand} />
          <Text style={styles.summaryText}>
            <Text style={styles.summaryStrong}>
              {summary.withTransport} / {summary.total}
            </Text>{" "}
            {t("transport.goWithDrivers")}
          </Text>
        </View>

        {/* Role toggle */}
        <View style={styles.roleRow}>
          <RoleButton
            label={t("transport.findSeat")}
            icon="search-outline"
            active={role === "passenger"}
            onPress={() => setRole("passenger")}
          />
          <RoleButton
            label={t("transport.offerSeat")}
            icon="car-sport-outline"
            active={role === "driver"}
            onPress={() => setRole("driver")}
          />
        </View>

        {role === "passenger" ? (
          <PassengerView
            offers={otherOffers}
            loading={vehiclesQuery.isLoading}
            onTake={handleTakeSeat}
            onCancel={handleCancelSeat}
            takingId={takeSeat.isPending ? takeSeat.variables ?? null : null}
          />
        ) : (
          <DriverView
            myOffers={myOffers}
            loading={vehiclesQuery.isLoading}
            onAdd={() => setOfferOpen(true)}
            onDeactivate={handleDeactivate}
            onApproveSeat={handleApproveSeat}
            onRejectSeat={handleRejectSeat}
            seatActionPending={approveSeat.isPending || cancelSeat.isPending}
          />
        )}
      </ScrollView>

      <OfferSheet
        visible={offerOpen}
        onClose={() => setOfferOpen(false)}
        slug={slug!}
        eventStartsAt={event.starts_at}
      />
    </SafeAreaView>
  );
}

// ===========================================================================
// Passenger
// ===========================================================================

function PassengerView({
  offers,
  loading,
  onTake,
  onCancel,
  takingId,
}: {
  offers: EventVehicleOffer[];
  loading: boolean;
  onTake: (offer: EventVehicleOffer) => void;
  onCancel: (offer: EventVehicleOffer) => void;
  takingId: number | null;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const groups = useMemo(() => {
    const map = new Map<string, EventVehicleOffer[]>();
    for (const offer of offers) {
      const key = offer.pickup_location?.trim() || t("transport.noPickup");
      const arr = map.get(key) ?? [];
      arr.push(offer);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [offers, t]);

  if (loading) {
    return <ActivityIndicator color={c.brand} style={{ marginTop: spacing.xl }} />;
  }

  if (offers.length === 0) {
    return (
      <View style={styles.empty}>
        <Ionicons name="car-outline" size={32} color={c.textSecondary} />
        <Text style={styles.emptyText}>{t("transport.noneOffer")}</Text>
      </View>
    );
  }

  return (
    <View>
      {groups.map(([location, groupOffers]) => (
        <View key={location} style={styles.group}>
          <View style={styles.groupHeader}>
            <Ionicons name="location-outline" size={14} color={c.textSecondary} />
            <Text style={styles.groupTitle}>{location}</Text>
          </View>
          {groupOffers.map((offer) => (
            <VehicleOfferCard
              key={offer.id}
              offer={offer}
              onTake={() => onTake(offer)}
              onCancel={() => onCancel(offer)}
              taking={takingId === offer.id}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function VehicleOfferCard({
  offer,
  onTake,
  onCancel,
  taking,
}: {
  offer: EventVehicleOffer;
  onTake: () => void;
  onCancel: () => void;
  taking: boolean;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const time = formatTime(offer.pickup_time);
  const seat = offer.my_seat;
  const confirmed = seat?.status === "confirmed";

  return (
    <View style={styles.offerCard}>
      <View style={styles.offerHeader}>
        {confirmed ? (
          <Avatar name={offer.driver.first_name ?? "?"} size={40} />
        ) : (
          <View style={styles.driverIcon}>
            <Ionicons name="person-outline" size={18} color={c.brand} />
          </View>
        )}
        <View style={styles.offerHeaderText}>
          <Text style={styles.offerDriver}>
            {offer.driver.first_name ? t("transport.seatOfDriver", { name: offer.driver.first_name }) : t("transport.seatAvailable")}
          </Text>
          <Text style={styles.offerMeta}>
            {t("transport.seatsFree", { available: offer.seats_available, offered: offer.seats_offered })}
            {time ? t("transport.leavesAt", { time }) : ""}
          </Text>
        </View>
      </View>

      {confirmed && offer.vehicle ? <VehicleDetailCard offer={offer} /> : null}
      {offer.notes ? <Text style={styles.offerNotes}>“{offer.notes}”</Text> : null}

      {seat ? (
        <View style={styles.seatRow}>
          <View
            style={[
              styles.statusChip,
              confirmed ? styles.statusConfirmed : styles.statusPending,
            ]}
          >
            <Ionicons
              name={confirmed ? "checkmark-circle" : "time-outline"}
              size={13}
              color={confirmed ? c.success : c.highlight}
            />
            <Text
              style={[
                styles.statusChipText,
                { color: confirmed ? c.success : c.highlight },
              ]}
            >
              {confirmed ? t("transport.confirmed") : t("transport.pendingApproval")}
            </Text>
          </View>
          <TouchableOpacity onPress={onCancel}>
            <Text style={styles.cancelLink}>{t("transport.cancelSeat")}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <Button
          title={offer.is_full ? t("transport.full") : offer.requires_approval ? t("transport.requestSeat") : t("transport.takeSeat")}
          variant={offer.is_full ? "ghost" : "primary"}
          onPress={onTake}
          disabled={offer.is_full || taking}
          loading={taking}
          style={{ marginTop: spacing.sm }}
        />
      )}
    </View>
  );
}

function VehicleDetailCard({ offer }: { offer: EventVehicleOffer }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const v = offer.vehicle!;
  const typeLabel = vehicleTypeLabel(v.vehicle_type);
  const descr = [v.make, v.model].filter(Boolean).join(" ");

  return (
    <View style={styles.detailCard}>
      <View style={styles.detailRow}>
        <Ionicons name="car" size={14} color={c.brand} />
        <Text style={styles.detailText}>
          {typeLabel}
          {descr ? ` · ${descr}` : ""}
          {v.year ? ` · ${v.year}` : ""}
        </Text>
      </View>
      <View style={styles.detailRow}>
        <Ionicons name="pricetag-outline" size={14} color={c.brand} />
        <Text style={styles.detailText}>
          {t("transport.plate", { plate: v.plate })}
          {v.color ? ` · ${v.color}` : ""} · {t("transport.seatsCount", { count: v.capacity })}
        </Text>
      </View>
    </View>
  );
}

// ===========================================================================
// Driver
// ===========================================================================

function DriverView({
  myOffers,
  loading,
  onAdd,
  onDeactivate,
  onApproveSeat,
  onRejectSeat,
  seatActionPending,
}: {
  myOffers: EventVehicleOffer[];
  loading: boolean;
  onAdd: () => void;
  onDeactivate: (offer: EventVehicleOffer) => void;
  onApproveSeat: (offer: EventVehicleOffer, seat: EventVehicleSeatInfo) => void;
  onRejectSeat: (offer: EventVehicleOffer, seat: EventVehicleSeatInfo) => void;
  seatActionPending: boolean;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  if (loading) {
    return <ActivityIndicator color={c.brand} style={{ marginTop: spacing.xl }} />;
  }

  return (
    <View>
      {myOffers.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="car-sport-outline" size={32} color={c.textSecondary} />
          <Text style={styles.emptyText}>{t("transport.noOffersYet")}</Text>
        </View>
      ) : (
        myOffers.map((offer) => (
          <View key={offer.id} style={styles.offerCard}>
            <View style={styles.offerHeader}>
              <View style={styles.driverIcon}>
                <Ionicons name="car-sport" size={18} color={c.brand} />
              </View>
              <View style={styles.offerHeaderText}>
                <Text style={styles.offerDriver}>{t("transport.yourOffer")}</Text>
                <Text style={styles.offerMeta}>
                  {t("transport.offerMeta", {
                    confirmed: offer.seats_confirmed,
                    available: offer.seats_available,
                    offered: offer.seats_offered,
                  })}
                  {formatTime(offer.pickup_time) ? t("transport.leavesAt", { time: formatTime(offer.pickup_time) }) : ""}
                </Text>
              </View>
            </View>

            {offer.vehicle ? <VehicleDetailCard offer={offer} /> : null}

            <Text style={styles.passengersLabel}>{t("transport.passengers")}</Text>
            {offer.seats && offer.seats.length > 0 ? (
              offer.seats.map((seat) => (
                <View key={seat.id} style={styles.passengerBlock}>
                  <View style={styles.passengerRow}>
                    <Avatar name={`${seat.passenger?.first_name ?? ""} ${seat.passenger?.last_name ?? ""}`.trim() || "?"} size={28} />
                    <Text style={styles.passengerName}>
                      {seat.passenger?.first_name} {seat.passenger?.last_name}
                    </Text>
                    <Text
                      style={[
                        styles.passengerStatus,
                        { color: seat.status === "confirmed" ? c.success : c.highlight },
                      ]}
                    >
                      {seat.status === "confirmed" ? t("transport.confirmed") : t("transport.pending")}
                    </Text>
                  </View>
                  {seat.status === "requested" ? (
                    <View style={styles.seatActions}>
                      <TouchableOpacity
                        style={[styles.seatActionButton, styles.seatRejectButton]}
                        onPress={() => onRejectSeat(offer, seat)}
                        disabled={seatActionPending}
                      >
                        <Text style={styles.seatRejectText}>{t("transport.reject")}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.seatActionButton, styles.seatApproveButton]}
                        onPress={() => onApproveSeat(offer, seat)}
                        disabled={seatActionPending}
                      >
                        <Text style={styles.seatApproveText}>{t("transport.approve")}</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              ))
            ) : (
              <Text style={styles.noPassengers}>{t("transport.noPassengers")}</Text>
            )}

            <TouchableOpacity onPress={() => onDeactivate(offer)} style={styles.deactivateButton}>
              <Ionicons name="close-circle-outline" size={16} color={c.dangerText} />
              <Text style={styles.deactivateText}>{t("transport.deactivateTitle")}</Text>
            </TouchableOpacity>
          </View>
        ))
      )}

      <Button
        title={t("transport.offerASeat")}
        variant="primary"
        onPress={onAdd}
        style={{ marginTop: spacing.md }}
      />
    </View>
  );
}

// ===========================================================================
// Offer sheet
// ===========================================================================

function OfferSheet({
  visible,
  onClose,
  slug,
  eventStartsAt,
}: {
  visible: boolean;
  onClose: () => void;
  slug: string;
  eventStartsAt: string | null;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const vehiclesQuery = useVehicles();
  const offer = useOfferVehicle(slug);
  const vehicles = vehiclesQuery.data ?? [];

  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [seats, setSeats] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [pickupTime, setPickupTime] = useState("");
  const [notes, setNotes] = useState("");
  const [requiresApproval, setRequiresApproval] = useState(false);

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId) ?? null;

  const reset = () => {
    setVehicleId(null);
    setSeats("");
    setPickupLocation("");
    setPickupTime("");
    setNotes("");
    setRequiresApproval(false);
  };

  const buildPickupTime = (): string | null | false => {
    if (!pickupTime.trim()) return null;
    const m = /^(\d{1,2}):(\d{2})$/.exec(pickupTime.trim());
    const datePart = (eventStartsAt ?? "").slice(0, 10);
    if (!m || !datePart) return false; // invalid
    return `${datePart}T${pad2(Number(m[1]))}:${m[2]}:00`;
  };

  const handleSubmit = async () => {
    if (!selectedVehicle) {
      Alert.alert(t("transport.chooseVehicleTitle"), t("transport.chooseVehicleMessage"));
      return;
    }
    const seatsInt = parseInt(seats, 10);
    if (!seatsInt || seatsInt < 1) {
      Alert.alert(t("transport.invalidSeatsTitle"), t("transport.invalidSeatsMessage"));
      return;
    }
    if (seatsInt > selectedVehicle.capacity) {
      Alert.alert(t("transport.tooManyTitle"), t("transport.tooManyMessage", { capacity: selectedVehicle.capacity }));
      return;
    }
    const pickup = buildPickupTime();
    if (pickup === false) {
      Alert.alert(t("transport.invalidTimeTitle"), t("transport.invalidTimeMessage"));
      return;
    }
    try {
      await offer.mutateAsync({
        vehicle_id: selectedVehicle.id,
        seats_offered: seatsInt,
        pickup_location: pickupLocation.trim() || null,
        pickup_time: pickup,
        notes: notes.trim() || null,
        requires_approval: requiresApproval,
      });
      reset();
      onClose();
    } catch (err: any) {
      const status = err?.response?.status;
      const message =
        status === 422
          ? Object.values(err.response.data?.errors ?? {}).flat().join("\n") ||
            err.response.data?.message ||
            t("transport.invalidData")
          : err?.response?.data?.message ?? t("transport.tryAgain");
      Alert.alert(t("transport.offerError"), message);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t("transport.offerSheetTitle")}>
      <View style={styles.sheetBody}>
        {vehicles.length === 0 ? (
          <View style={styles.noVehicles}>
            <Ionicons name="car-outline" size={28} color={c.textSecondary} />
            <Text style={styles.noVehiclesText}>{t("transport.noVehicles")}</Text>
            <Button
              title={t("transport.goToProfile")}
              variant="secondary"
              onPress={() => {
                onClose();
                router.push("/(tabs)/profile");
              }}
            />
          </View>
        ) : (
          <>
            <Text style={styles.sheetLabel}>{t("transport.vehicle")}</Text>
            {vehicles.map((v: UserVehicle) => {
              const selected = v.id === vehicleId;
              return (
                <TouchableOpacity
                  key={v.id}
                  style={[styles.vehicleOption, selected && styles.vehicleOptionSelected]}
                  onPress={() => setVehicleId(v.id)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={selected ? "radio-button-on" : "radio-button-off"}
                    size={18}
                    color={selected ? c.brand : c.textSecondary}
                  />
                  <Text style={styles.vehicleOptionText}>
                    {vehicleTypeLabel(v.vehicle_type)} · {v.plate} ·{" "}
                    {t("transport.seatsCount", { count: v.capacity })}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <Text style={styles.sheetLabel}>{t("transport.seatsOffered")}</Text>
            <TextInput
              style={styles.input}
              value={seats}
              onChangeText={setSeats}
              keyboardType="number-pad"
              placeholder={selectedVehicle ? t("transport.maxN", { n: selectedVehicle.capacity }) : t("transport.seatsExample")}
              placeholderTextColor={c.textSecondary}
            />

            <Text style={styles.sheetLabel}>{t("transport.pickupPoint")}</Text>
            <TextInput
              style={styles.input}
              value={pickupLocation}
              onChangeText={setPickupLocation}
              placeholder={t("transport.pickupPlaceholder")}
              placeholderTextColor={c.textSecondary}
            />

            <Text style={styles.sheetLabel}>{t("transport.departureTime")}</Text>
            <TextInput
              style={styles.input}
              value={pickupTime}
              onChangeText={setPickupTime}
              keyboardType="numbers-and-punctuation"
              placeholder="06:30"
              placeholderTextColor={c.textSecondary}
              maxLength={5}
            />

            <Text style={styles.sheetLabel}>{t("transport.notes")}</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              value={notes}
              onChangeText={setNotes}
              placeholder={t("transport.notesPlaceholder")}
              placeholderTextColor={c.textSecondary}
              multiline
            />

            <View style={styles.approvalRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.approvalLabel}>{t("transport.approveEach")}</Text>
                <Text style={styles.approvalHint}>{t("transport.approveEachHint")}</Text>
              </View>
              <Switch
                value={requiresApproval}
                onValueChange={setRequiresApproval}
                trackColor={{ true: c.brand, false: c.border }}
                thumbColor={c.surface}
              />
            </View>

            <Button
              title={t("transport.publishOffer")}
              variant="primary"
              onPress={handleSubmit}
              loading={offer.isPending}
              style={{ marginTop: spacing.md }}
            />
          </>
        )}
      </View>
    </Sheet>
  );
}

function RoleButton({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <TouchableOpacity
      style={[styles.roleButton, active && styles.roleButtonActive]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Ionicons name={icon} size={18} color={active ? c.onBrand : c.brand} />
      <Text style={[styles.roleButtonText, active && styles.roleButtonTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.xl,
  },
  gateText: { fontSize: typography.sizes.sm, color: c.textSecondary, textAlign: "center", lineHeight: 20 },
  link: { color: c.brand, fontWeight: typography.weights.semibold },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    backgroundColor: c.surface,
  },
  backButton: { width: 36, height: 36, justifyContent: "center", alignItems: "center" },
  headerTitle: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: c.textPrimary },
  content: { padding: spacing.lg },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: c.brandSubtle,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.lg,
  },
  summaryText: { flex: 1, fontSize: typography.sizes.sm, color: c.textPrimary },
  summaryStrong: { fontWeight: typography.weights.bold, color: c.brand },
  roleRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.lg },
  roleButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.brand,
    backgroundColor: c.surface,
  },
  roleButtonActive: { backgroundColor: c.brand },
  roleButtonText: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: c.brand },
  roleButtonTextActive: { color: c.onBrand },
  empty: { alignItems: "center", paddingVertical: spacing["2xl"], gap: spacing.sm },
  emptyText: { fontSize: typography.sizes.sm, color: c.textSecondary, textAlign: "center" },
  group: { marginBottom: spacing.lg },
  groupHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: spacing.sm },
  groupTitle: { fontSize: typography.sizes.xs, color: c.textSecondary, fontWeight: typography.weights.semibold, textTransform: "uppercase", letterSpacing: 0.5 },
  offerCard: {
    backgroundColor: c.surface,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: c.border,
  },
  offerHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  driverIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.brandSubtleStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  offerHeaderText: { flex: 1 },
  offerDriver: { fontSize: typography.sizes.base, fontWeight: typography.weights.semibold, color: c.textPrimary },
  offerMeta: { fontSize: typography.sizes.xs, color: c.textSecondary, marginTop: 2 },
  offerNotes: { fontSize: typography.sizes.sm, color: c.textSecondary, fontStyle: "italic", marginTop: spacing.sm },
  detailCard: {
    backgroundColor: c.background,
    borderRadius: 10,
    padding: spacing.sm,
    marginTop: spacing.sm,
    gap: 4,
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  detailText: { fontSize: typography.sizes.xs, color: c.textPrimary },
  seatRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
  },
  statusChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  statusConfirmed: { backgroundColor: c.successSubtle },
  statusPending: { backgroundColor: c.warningSubtle },
  statusChipText: { fontSize: 11, fontWeight: typography.weights.semibold },
  cancelLink: { fontSize: typography.sizes.sm, color: c.dangerText, fontWeight: typography.weights.medium },
  passengersLabel: { fontSize: typography.sizes.xs, color: c.textSecondary, fontWeight: typography.weights.semibold, marginTop: spacing.md, marginBottom: spacing.sm, textTransform: "uppercase" },
  passengerBlock: { paddingVertical: 4 },
  passengerRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: 4 },
  passengerName: { flex: 1, fontSize: typography.sizes.sm, color: c.textPrimary },
  passengerStatus: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semibold },
  noPassengers: { fontSize: typography.sizes.xs, color: c.textSecondary },
  seatActions: { flexDirection: "row", gap: spacing.sm, marginTop: 6, marginLeft: 38 },
  seatActionButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 8,
  },
  seatApproveButton: { backgroundColor: c.brand },
  seatApproveText: { fontSize: typography.sizes.xs, color: c.onBrand, fontWeight: typography.weights.semibold },
  seatRejectButton: { backgroundColor: c.dangerSubtle },
  seatRejectText: { fontSize: typography.sizes.xs, color: c.dangerText, fontWeight: typography.weights.semibold },
  deactivateButton: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.md, alignSelf: "flex-start" },
  deactivateText: { fontSize: typography.sizes.sm, color: c.dangerText, fontWeight: typography.weights.medium },
  sheetBody: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  sheetLabel: { fontSize: typography.sizes.xs, color: c.textSecondary, fontWeight: typography.weights.semibold, textTransform: "uppercase", letterSpacing: 0.5, marginTop: spacing.md, marginBottom: 6 },
  input: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
  },
  inputMultiline: { minHeight: 70, textAlignVertical: "top" },
  vehicleOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    marginBottom: spacing.sm,
  },
  vehicleOptionSelected: { borderColor: c.brand, backgroundColor: c.brandSubtle },
  vehicleOptionText: { flex: 1, fontSize: typography.sizes.sm, color: c.textPrimary },
  approvalRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.lg },
  approvalLabel: { fontSize: typography.sizes.sm, fontWeight: typography.weights.semibold, color: c.textPrimary },
  approvalHint: { fontSize: typography.sizes.xs, color: c.textSecondary, lineHeight: 16, marginTop: 2 },
  noVehicles: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.lg },
  noVehiclesText: { fontSize: typography.sizes.sm, color: c.textSecondary, textAlign: "center", lineHeight: 20 },
});
