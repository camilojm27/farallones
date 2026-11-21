import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Switch } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button, Sheet, Icon, Notice, EmptyState, SkeletonRows, useToast } from "../ui";
import { LoadErrorState } from "../LoadErrorState";
import { useVehicles } from "../../hooks/useProfile";
import { useOfferVehicle, useUpdateOffer } from "../../hooks/useTransport";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { vehicleTypeLabel } from "../../utils/labels";
import { buildPickupTime, editableTime } from "../../utils/transport";
import { spacing } from "../../constants/spacing";
import type { EventVehicleOffer, UserVehicle } from "../../types";
import { makeStyles } from "./styles";

export function OfferSheet({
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
  const toast = useToast();
  const vehiclesQuery = useVehicles();
  const offer = useOfferVehicle(slug);
  const updateOffer = useUpdateOffer(slug);
  const vehicles = vehiclesQuery.data ?? [];

  const [vehicleId, setVehicleId] = useState<number | null>(existing?.vehicle?.id ?? null);
  const [seats, setSeats] = useState(existing ? String(existing.seats_offered) : "");
  const [pickupLocation, setPickupLocation] = useState(existing?.pickup_location ?? "");
  const [pickupTime, setPickupTime] = useState(editableTime(existing?.pickup_time));
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [requiresApproval, setRequiresApproval] = useState(existing?.requires_approval ?? false);

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId) ?? existing?.vehicle ?? null;

  const [error, setError] = useState("");
  const notify = (title: string, message: string) => setError(`${title}. ${message}`);

  const reset = () => {
    setVehicleId(null);
    setSeats("");
    setPickupLocation("");
    setPickupTime("");
    setNotes("");
    setRequiresApproval(false);
  };

  const handleSubmit = async () => {
    if (offer.isPending || updateOffer.isPending) return;
    setError("");
    if (!selectedVehicle) {
      notify(t("transport.chooseVehicleTitle"), t("transport.chooseVehicleMessage"));
      return;
    }
    const seatsInt = Number(seats);
    if (!Number.isInteger(seatsInt) || seatsInt < 1) {
      notify(t("transport.invalidSeatsTitle"), t("transport.invalidSeatsMessage"));
      return;
    }
    if (seatsInt > selectedVehicle.capacity) {
      notify(t("transport.tooManyTitle"), t("transport.tooManyMessage", { capacity: selectedVehicle.capacity }));
      return;
    }
    const pickup = buildPickupTime(pickupTime, eventStartsAt);
    if (pickup === false) {
      notify(t("transport.invalidTimeTitle"), t("transport.invalidTimeMessage"));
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
      toast.show(t("transport.offerSaved"));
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
      notify(t("transport.offerError"), message);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={existing ? t("common.edit") : t("transport.offerSheetTitle")}>
      <View style={styles.sheetBody}>
        {!!error && <Notice kind="negative" message={error} />}
        {vehiclesQuery.isLoading ? <SkeletonRows leading="none" /> : vehiclesQuery.isError ? <LoadErrorState onRetry={() => vehiclesQuery.refetch()} /> : vehicles.length === 0 && !existing?.vehicle ? (
          <EmptyState title={t("transport.noVehicles")} actionLabel={t("transport.goToProfile")} onAction={() => {
            onClose();
            router.push("/(profile)/profile");
          }} />
        ) : (
          <>
            <Text style={styles.sheetLabel}>{t("transport.vehicle")}</Text>
            {existing?.vehicle && <Text style={styles.vehicleOptionText}>{vehicleTypeLabel(existing.vehicle.vehicle_type)}. {existing.vehicle.plate}.</Text>}
            {(existing ? [] : vehicles).map((v: UserVehicle) => {
              const selected = v.id === vehicleId;
              return (
                <TouchableOpacity
                  key={v.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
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
                    {vehicleTypeLabel(v.vehicle_type)}. {v.plate}.{" "}
                    {t("transport.seatsCount", { count: v.capacity })}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <Text style={styles.sheetLabel}>{t("transport.seatsOffered")}</Text>
            <TextInput
              style={styles.input}
              accessibilityLabel={t("transport.seatsOffered")}
              value={seats}
              onChangeText={setSeats}
              keyboardType="number-pad"
              placeholder={selectedVehicle ? t("transport.maxN", { n: selectedVehicle.capacity }) : t("transport.seatsExample")}
              placeholderTextColor={c.inputPlaceholder}
            />

            <Text style={styles.sheetLabel}>{t("transport.pickupPoint")}</Text>
            <TextInput
              style={styles.input}
              accessibilityLabel={t("transport.pickupPoint")}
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
              accessibilityLabel={t("transport.departureTime")}
              placeholder={t("transport.timeExample")}
              placeholderTextColor={c.inputPlaceholder}
              maxLength={5}
            />

            <Text style={styles.sheetLabel}>{t("transport.notes")}</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              accessibilityLabel={t("transport.notes")}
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
                accessibilityLabel={t("transport.approveEach")}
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

