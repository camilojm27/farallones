import { Pressable, StyleSheet, Text, View } from "react-native";
import { closeSentence } from "../../utils/transport";
import { useTranslation } from "react-i18next";
import { Avatar, Button, Sheet } from "../ui";
import { SeatTicks } from "../brand";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { formatClock } from "../../utils/eventPresentation";
import { vehicleTypeLabel } from "../../utils/labels";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import type { EventVehicleOffer, EventVehicleSeatInfo } from "../../types";
import type { ThemeTokens } from "../../theme";

export function OfferRow({ offer, onPress }: { offer: EventVehicleOffer; onPress?: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { t, i18n } = useTranslation();
  const Row = onPress ? Pressable : View;
  return (
    <Row style={styles.row} onPress={onPress} accessibilityRole={onPress ? "button" : undefined}>
      <Avatar name={offer.driver.first_name ?? undefined} size={44} />
      <View style={styles.body}>
        <Text style={styles.title}>{offer.is_mine ? t("transport.yourOffer") : offer.driver.first_name ? t("transport.seatOfDriver", { name: offer.driver.first_name }) : t("transport.seatAvailable")}</Text>
        <Text style={styles.detail}>{t("transport.seatsFree", { available: offer.seats_available, offered: offer.seats_offered })}{offer.pickup_time ? closeSentence(t("transport.leavesAt", { time: formatClock(offer.pickup_time, i18n.language) })) : ""}</Text>
        <SeatTicks taken={offer.seats_occupied} capacity={offer.seats_offered} style={styles.ticks} />
      </View>
    </Row>
  );
}

export function DriverRequests({ offer, disabled, onApprove, onReject }: {
  offer: EventVehicleOffer; disabled: boolean;
  onApprove: (seat: EventVehicleSeatInfo) => void;
  onReject: (seat: EventVehicleSeatInfo) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const seats = (offer.seats ?? []).filter((seat) => seat.status !== "cancelled");
  return <View style={styles.requests}>
    {!seats.length && <Text style={styles.detail}>{t("transport.noPassengers")}</Text>}
    {seats.map((seat) => <View key={seat.id} style={styles.request}>
      <View style={styles.row}>
        <Avatar name={[seat.passenger?.first_name, seat.passenger?.last_name].filter(Boolean).join(" ")} size={36} />
        <View style={styles.body}>
          <Text style={styles.title}>{[seat.passenger?.first_name, seat.passenger?.last_name].filter(Boolean).join(" ") || t("transport.thisPassenger")}</Text>
          <Text style={styles.detail}>{t(seat.status === "confirmed" ? "transport.confirmed" : "transport.pendingApproval")}</Text>
        </View>
      </View>
      {seat.status === "requested" && <View style={styles.actions}>
        <Button title={t("transport.approve")} variant="inverse" size="small" disabled={disabled} onPress={() => onApprove(seat)} />
        <Button title={t("transport.reject")} variant="ghost" size="small" disabled={disabled} onPress={() => onReject(seat)} />
      </View>}
    </View>)}
  </View>;
}

export function OfferDetailSheet({ offer, onClose, onTake, onCancel, onEdit, onWithdraw, pending, ended, hasRide }: {
  offer?: EventVehicleOffer; onClose: () => void; onTake: () => void; onCancel: () => void;
  onEdit: () => void; onWithdraw: () => void; pending: boolean; ended: boolean; hasRide: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const status = offer?.my_seat?.status;
  return <Sheet visible={!!offer} onClose={onClose} title={t("transport.offerDetail")}>
    {offer && <View style={styles.sheet}>
      <OfferRow offer={offer} />
      <Text style={styles.title}>{offer.pickup_location || t("transport.noPickup")}</Text>
      <Text style={styles.detail}>{offer.notes || t("transport.noNotes")}</Text>
      {offer.vehicle && <View style={styles.sheet}>
        <Text style={styles.title}>{[vehicleTypeLabel(offer.vehicle.vehicle_type), offer.vehicle.make, offer.vehicle.model, offer.vehicle.year].filter(Boolean).join(" ")}</Text>
        <Text style={styles.detail}>{t("transport.vehicleDescription", { plate: offer.vehicle.plate, color: offer.vehicle.color || t("transport.noColor"), count: offer.vehicle.capacity })}</Text>
      </View>}
      {!offer.is_mine && status && <Text style={styles.title}>{t(status === "confirmed" ? "transport.confirmed" : status === "requested" ? "transport.pendingApproval" : "transport.cancelledSeat")}</Text>}
      {ended ? <Text style={styles.detail}>{t("transport.ended")}</Text> : offer.is_mine ? <>
        <Button title={t("common.edit")} variant="secondary" onPress={onEdit} />
        <Button title={t("transport.deactivateTitle")} variant="ghost" onPress={onWithdraw} />
      </> : status === "confirmed" || status === "requested" ?
        <Button title={t("transport.cancelSeat")} variant="secondary" onPress={onCancel} disabled={pending} /> : <>
          <Text style={styles.detail}>{t(offer.requires_approval ? "transport.approvalNeeded" : "transport.immediateSeat")}</Text>
          <Button title={t(offer.is_full ? "transport.full" : "transport.takeSeat")} onPress={onTake} loading={pending} disabled={offer.is_full || hasRide || !offer.is_active} />
          {hasRide && <Text style={styles.detail}>{t("transport.alreadyHasRide")}</Text>}
        </>}
    </View>}
  </Sheet>;
}

const makeStyles = (c: ThemeTokens) => StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.lg, borderBottomWidth: 1, borderBottomColor: c.border, minHeight: 48 },
  body: { flex: 1, gap: spacing.xs },
  title: { ...textStyles.labelMedium, color: c.textPrimary },
  detail: { ...textStyles.paragraphSmall, color: c.textSecondary },
  ticks: { width: 100 },
  requests: { paddingLeft: spacing.md },
  request: { paddingBottom: spacing.md },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, paddingTop: spacing.sm },
  sheet: { gap: spacing.md, paddingBottom: spacing.lg },
});
