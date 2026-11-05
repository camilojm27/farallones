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
import { Icon, type IconName } from "../../../../../components/ui/Icon";
import { useTranslation } from "react-i18next";
import { textStyles } from "../../../../../constants/typography";
import { radii } from "../../../../../constants/radii";
import { spacing } from "../../../../../constants/spacing";
import { Avatar, Button, ScreenHeader, Sheet } from "../../../../../components/ui";
import { useEvent } from "../../../../../hooks/useEvent";
import { useVehicles } from "../../../../../hooks/useProfile";
import {
  useEventVehicles,
  useOfferVehicle,
  useUpdateOffer,
  useDeactivateOffer,
  useTakeSeat,
  useApproveSeat,
  useCancelSeat,
} from "../../../../../hooks/useTransport";
import { vehicleTypeLabel } from "../../../../../utils/labels";
import type { EventVehicleOffer, EventVehicleSeatInfo, UserVehicle } from "../../../../../types";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import { useTheme } from "../../../../../hooks/useTheme";
import type { ThemeTokens } from "../../../../../theme";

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
  const [editingOffer, setEditingOffer] = useState<EventVehicleOffer | undefined>();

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

  const handleActionError = (err: any) => Alert.alert(t('transport.offerError'), err?.response?.data?.message ?? t('transport.tryAgain'));

  const handleCancelSeat = (offer: EventVehicleOffer) => {
    if (!offer.my_seat) return;
    cancelSeat.mutate({ offerId: offer.id, seatId: offer.my_seat.id }, { onError: handleActionError });
  };

  const handleDeactivate = (offer: EventVehicleOffer) => {
    Alert.alert(t("transport.deactivateTitle"), t("transport.deactivateMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("transport.deactivate"), style: "destructive", onPress: () => deactivateOffer.mutate(offer.id, { onError: handleActionError }) },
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
        onPress: () => cancelSeat.mutate({ offerId: offer.id, seatId: seat.id }, { onError: handleActionError }),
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
        <Icon name="alert-circle-outline" size={40} color={c.textPrimary} />
        <Text style={styles.gateText}>{t("transport.loadError")}</Text>
        <Button title={t("common.back")} variant="secondary" size="medium" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const header = <ScreenHeader back title={t("transport.title")} size="compact" />;

  if (!event.requires_transport) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        {header}
        <View style={styles.centered}>
          <Icon name="car-outline" size={40} color={c.textPrimary} />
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
          <Icon name="ticket-outline" size={40} color={c.textPrimary} />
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
          <Text style={styles.summaryStrong}>
            {summary.withTransport} / {summary.total}
          </Text>
          <Text style={styles.summaryText}>{t("transport.goWithDrivers")}</Text>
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
            onAdd={() => { setEditingOffer(undefined); setOfferOpen(true); }}
            onEdit={(offer) => { setEditingOffer(offer); setOfferOpen(true); }}
            onDeactivate={handleDeactivate}
            onApproveSeat={handleApproveSeat}
            onRejectSeat={handleRejectSeat}
            seatActionPending={approveSeat.isPending || cancelSeat.isPending}
          />
        )}
      </ScrollView>

      <OfferSheet
        key={`${offerOpen}-${editingOffer?.id ?? "new"}`}
        existing={editingOffer}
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
        <Icon name="car-outline" size={32} color={c.textPrimary} />
        <Text style={styles.emptyText}>{t("transport.noneOffer")}</Text>
      </View>
    );
  }

  return (
    <View>
      {groups.map(([location, groupOffers]) => (
        <View key={location} style={styles.group}>
          <View style={styles.groupHeader}>
            <Icon name="location-outline" size={18} color={c.textPrimary} />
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
            <Icon name="person-outline" size={20} color={c.textPrimary} />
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
            <Icon
              name={confirmed ? "checkmark-circle" : "time-outline"}
              size={13}
              color={confirmed ? c.successText : c.warningText}
            />
            <Text
              style={[
                styles.statusChipText,
                { color: confirmed ? c.successText : c.warningText },
              ]}
            >
              {confirmed ? t("transport.confirmed") : t("transport.pendingApproval")}
            </Text>
          </View>
          <Button title={t("transport.cancelSeat")} variant="ghost" size="small" onPress={onCancel} />
        </View>
      ) : (
        <Button
          title={offer.is_full ? t("transport.full") : offer.requires_approval ? t("transport.requestSeat") : t("transport.takeSeat")}
          variant={offer.is_full ? "secondary" : "primary"}
          size="medium"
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
        <Icon name="car" size={16} color={c.textSecondary} />
        <Text style={styles.detailText}>
          {typeLabel}
          {descr ? ` · ${descr}` : ""}
          {v.year ? ` · ${v.year}` : ""}
        </Text>
      </View>
      <View style={styles.detailRow}>
        <Icon name="pricetag-outline" size={16} color={c.textSecondary} />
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
  onEdit,
  onDeactivate,
  onApproveSeat,
  onRejectSeat,
  seatActionPending,
}: {
  myOffers: EventVehicleOffer[];
  loading: boolean;
  onAdd: () => void;
  onEdit: (offer: EventVehicleOffer) => void;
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
          <Icon name="car-sport-outline" size={32} color={c.textPrimary} />
          <Text style={styles.emptyText}>{t("transport.noOffersYet")}</Text>
        </View>
      ) : (
        myOffers.map((offer) => (
          <View key={offer.id} style={styles.offerCard}>
            <View style={styles.offerHeader}>
              <View style={styles.driverIcon}>
                <Icon name="car-sport" size={20} color={c.textPrimary} />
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
                        { color: seat.status === "confirmed" ? c.successText : c.warningText },
                      ]}
                    >
                      {seat.status === "confirmed" ? t("transport.confirmed") : t("transport.pending")}
                    </Text>
                  </View>
                  {seat.status === "requested" ? (
                    <View style={styles.seatActions}>
                      <Button
                        title={t("transport.reject")}
                        variant="secondary"
                        size="small"
                        style={styles.seatActionButton}
                        onPress={() => onRejectSeat(offer, seat)}
                        disabled={seatActionPending}
                      />
                      <Button
                        title={t("transport.approve")}
                        size="small"
                        style={styles.seatActionButton}
                        onPress={() => onApproveSeat(offer, seat)}
                        disabled={seatActionPending}
                      />
                    </View>
                  ) : null}
                </View>
              ))
            ) : (
              <Text style={styles.noPassengers}>{t("transport.noPassengers")}</Text>
            )}

            <Button title={t('common.edit')} variant="secondary" size="small" onPress={() => onEdit(offer)} />
            <Button
              title={t("transport.deactivateTitle")}
              icon="close-circle-outline"
              variant="danger"
              size="small"
              onPress={() => onDeactivate(offer)}
              style={styles.deactivateButton}
            />
          </View>
        ))
      )}

      <Button
        title={t("transport.offerASeat")}
        variant="primary"
        onPress={onAdd}
        style={{ marginTop: spacing.xl }}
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
  existing,
}: {
  visible: boolean;
  onClose: () => void;
  slug: string;
  eventStartsAt: string | null;
  existing?: EventVehicleOffer;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const vehiclesQuery = useVehicles();
  const offer = useOfferVehicle(slug);
  const updateOffer = useUpdateOffer(slug);
  const vehicles = vehiclesQuery.data ?? [];

  const [vehicleId, setVehicleId] = useState<number | null>(existing?.vehicle?.id ?? null);
  const [seats, setSeats] = useState(existing ? String(existing.seats_offered) : "");
  const [pickupLocation, setPickupLocation] = useState(existing?.pickup_location ?? "");
  const [pickupTime, setPickupTime] = useState(formatTime(existing?.pickup_time ?? null) ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [requiresApproval, setRequiresApproval] = useState(existing?.requires_approval ?? false);

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId) ?? existing?.vehicle ?? null;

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
    if (!m || !datePart || Number(m[1]) > 23 || Number(m[2]) > 59) return false; // invalid
    return `${datePart}T${pad2(Number(m[1]))}:${m[2]}:00`;
  };

  const handleSubmit = async () => {
    if (!selectedVehicle) {
      Alert.alert(t("transport.chooseVehicleTitle"), t("transport.chooseVehicleMessage"));
      return;
    }
    const seatsInt = Number(seats);
    if (!Number.isInteger(seatsInt) || seatsInt < 1) {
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
      const payload = {
        seats_offered: seatsInt,
        pickup_location: pickupLocation.trim() || null,
        pickup_time: pickup,
        notes: notes.trim() || null,
        requires_approval: requiresApproval,
      };
      if (existing) await updateOffer.mutateAsync({ offerId: existing.id, payload });
      else await offer.mutateAsync({ ...payload, vehicle_id: selectedVehicle.id });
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
    <Sheet visible={visible} onClose={onClose} title={existing ? t("common.edit") : t("transport.offerSheetTitle")}>
      <View style={styles.sheetBody}>
        {vehicles.length === 0 ? (
          <View style={styles.noVehicles}>
            <Icon name="car-outline" size={28} color={c.textPrimary} />
            <Text style={styles.noVehiclesText}>{t("transport.noVehicles")}</Text>
            <Button
              title={t("transport.goToProfile")}
              variant="secondary"
              onPress={() => {
                onClose();
                router.push("/(profile)/profile");
              }}
            />
          </View>
        ) : (
          <>
            <Text style={styles.sheetLabel}>{t("transport.vehicle")}</Text>
            {(existing ? [] : vehicles).map((v: UserVehicle) => {
              const selected = v.id === vehicleId;
              return (
                <TouchableOpacity
                  key={v.id}
                  style={[styles.vehicleOption, selected && styles.vehicleOptionSelected]}
                  onPress={() => setVehicleId(v.id)}
                  activeOpacity={0.8}
                >
                  <Icon
                    name={selected ? "radio-button-on" : "radio-button-off"}
                    size={22}
                    color={selected ? c.brand : c.borderStrong}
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
              placeholderTextColor={c.inputPlaceholder}
            />

            <Text style={styles.sheetLabel}>{t("transport.pickupPoint")}</Text>
            <TextInput
              style={styles.input}
              value={pickupLocation}
              onChangeText={setPickupLocation}
              placeholder={t("transport.pickupPlaceholder")}
              placeholderTextColor={c.inputPlaceholder}
            />

            <Text style={styles.sheetLabel}>{t("transport.departureTime")}</Text>
            <TextInput
              style={styles.input}
              value={pickupTime}
              onChangeText={setPickupTime}
              keyboardType="numbers-and-punctuation"
              placeholder="06:30"
              placeholderTextColor={c.inputPlaceholder}
              maxLength={5}
            />

            <Text style={styles.sheetLabel}>{t("transport.notes")}</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              value={notes}
              onChangeText={setNotes}
              placeholder={t("transport.notesPlaceholder")}
              placeholderTextColor={c.inputPlaceholder}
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
                trackColor={{ true: c.brand, false: c.borderStrong }}
                thumbColor={c.surface}
              />
            </View>

            <Button
              title={existing ? t("eventForm.saveChanges") : t("transport.publishOffer")}
              variant="primary"
              onPress={handleSubmit}
              loading={offer.isPending || updateOffer.isPending}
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
  icon: IconName;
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
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
    >
      <Icon name={icon} size={18} color={active ? c.textPrimary : c.textSecondary} />
      <Text style={[styles.roleButtonText, active && styles.roleButtonTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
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
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: c.background,
  },
  gateText: {
    ...textStyles.paragraphMedium,
    color: c.textSecondary,
    textAlign: "center",
  },
  content: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing["4xl"],
  },
  // A stat tile, Base-style: the number set large, the caption beneath.
  summaryCard: {
    backgroundColor: c.surfaceMuted,
    padding: spacing.lg,
    borderRadius: radii.md,
    marginBottom: spacing.lg,
    gap: 2,
  },
  summaryText: {
    ...textStyles.paragraphSmall,
    color: c.textSecondary,
  },
  summaryStrong: {
    ...textStyles.headingMedium,
    color: c.textPrimary,
  },
  // Segmented control: gray track, the chosen side lifted to the surface.
  roleRow: {
    flexDirection: "row",
    backgroundColor: c.surfaceMuted,
    borderRadius: radii.sm,
    padding: 4,
    marginBottom: spacing.lg,
  },
  roleButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    minHeight: 44,
    borderRadius: radii.sm - 2,
  },
  roleButtonActive: {
    backgroundColor: c.surface,
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  roleButtonText: {
    ...textStyles.labelSmall,
    color: c.textSecondary,
  },
  roleButtonTextActive: {
    color: c.textPrimary,
  },
  empty: {
    alignItems: "center",
    paddingVertical: spacing["3xl"],
    gap: spacing.md,
  },
  emptyText: {
    ...textStyles.paragraphMedium,
    color: c.textSecondary,
    textAlign: "center",
  },
  group: {
    marginBottom: spacing.lg,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  groupTitle: {
    ...textStyles.headingXSmall,
    color: c.textPrimary,
    flexShrink: 1,
  },
  offerCard: {
    paddingVertical: spacing.lg,
    gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
  },
  offerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  driverIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: c.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  offerHeaderText: {
    flex: 1,
    gap: 2,
  },
  offerDriver: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
  },
  offerMeta: {
    ...textStyles.paragraphSmall,
    color: c.textSecondary,
  },
  offerNotes: {
    ...textStyles.paragraphSmall,
    color: c.textPrimary,
  },
  detailCard: {
    backgroundColor: c.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: spacing.xs,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  detailText: {
    ...textStyles.paragraphSmall,
    color: c.textPrimary,
    flex: 1,
  },
  seatRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.xs,
  },
  statusConfirmed: {
    backgroundColor: c.successSubtle,
  },
  statusPending: {
    backgroundColor: c.warningSubtle,
  },
  statusChipText: {
    ...textStyles.labelXSmall,
  },
  passengersLabel: {
    ...textStyles.labelSmall,
    color: c.textPrimary,
    marginTop: spacing.sm,
  },
  passengerBlock: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  passengerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  passengerName: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
    flex: 1,
  },
  passengerStatus: {
    ...textStyles.labelXSmall,
  },
  noPassengers: {
    ...textStyles.paragraphSmall,
    color: c.textMuted,
  },
  seatActions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  seatActionButton: {
    flex: 1,
  },
  deactivateButton: {
    alignSelf: "flex-start",
    marginTop: spacing.xs,
  },
  sheetBody: {
    paddingBottom: spacing.md,
  },
  sheetLabel: {
    ...textStyles.labelSmall,
    color: c.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  input: {
    ...textStyles.paragraphMedium,
    lineHeight: undefined,
    minHeight: 48,
    backgroundColor: c.inputBackground,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: c.textPrimary,
  },
  inputMultiline: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  vehicleOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 2,
    borderColor: c.surfaceMuted,
    backgroundColor: c.surfaceMuted,
    marginBottom: spacing.sm,
  },
  vehicleOptionSelected: {
    borderColor: c.brand,
    backgroundColor: c.surface,
  },
  vehicleOptionText: {
    ...textStyles.labelSmall,
    color: c.textPrimary,
    flex: 1,
  },
  approvalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  approvalLabel: {
    ...textStyles.labelMedium,
    color: c.textPrimary,
  },
  approvalHint: {
    ...textStyles.paragraphSmall,
    color: c.textSecondary,
  },
  noVehicles: {
    alignItems: "flex-start",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  noVehiclesText: {
    ...textStyles.paragraphMedium,
    color: c.textSecondary,
  },
});
