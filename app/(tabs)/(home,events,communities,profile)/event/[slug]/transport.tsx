import { useEffect, useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Button, ConfirmSheet, EmptyState, ScreenHeader, SkeletonRows, useToast } from "../../../../../components/ui";
import { LoadErrorState } from "../../../../../components/LoadErrorState";
import { OfferSheet } from "../../../../../components/transport/OfferSheet";
import { DriverRequests, OfferDetailSheet, OfferRow } from "../../../../../components/transport/OfferRows";
import { useEvent } from "../../../../../hooks/useEvent";
import { useEventVehicles, useTakeSeat, useApproveSeat, useCancelSeat, useDeactivateOffer } from "../../../../../hooks/useTransport";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import { useTheme } from "../../../../../hooks/useTheme";
import { closeSentence, groupOffers, transportCount, transportSituation } from "../../../../../utils/transport";
import { formatClock } from "../../../../../utils/eventPresentation";
import { spacing } from "../../../../../constants/spacing";
import { textStyles } from "../../../../../constants/typography";
import type { EventVehicleOffer } from "../../../../../types";
import type { ThemeTokens } from "../../../../../theme";

type Decision = { title: string; message: string; label: string; run: () => void };

export default function TransportScreen() {
  const { slug, mode, role } = useLocalSearchParams<{ slug: string; mode?: string; role?: string }>();
  const { t, i18n } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const toast = useToast();
  const eventQuery = useEvent(slug);
  const event = eventQuery.data;
  const isGoing = event?.registration?.status === "going";
  const vehiclesQuery = useEventVehicles(isGoing ? slug : undefined);
  const takeSeat = useTakeSeat(slug!);
  const approveSeat = useApproveSeat(slug!);
  const cancelSeat = useCancelSeat(slug!);
  const deactivateOffer = useDeactivateOffer(slug!);
  const [offerOpen, setOfferOpen] = useState(false);
  const [editing, setEditing] = useState<EventVehicleOffer>();
  const [selectedId, setSelectedId] = useState<number>();
  const [decision, setDecision] = useState<Decision>();
  const modeHandled = useRef(false);
  useEffect(() => {
    if (!modeHandled.current && isGoing && event?.requires_transport && !event.has_ended && [mode, role].some((value) => value === "offer" || value === "driver")) {
      modeHandled.current = true;
      setOfferOpen(true);
    }
  }, [mode, role, isGoing, event]);
  const offers = vehiclesQuery.data ?? [];
  const selected = offers.find((offer) => offer.id === selectedId);
  const situation = transportSituation(offers);
  const hasRide = situation.kind === "driver" || situation.kind === "confirmed" || situation.kind === "requested";
  const busy = takeSeat.isPending || approveSeat.isPending || cancelSeat.isPending || deactivateOffer.isPending;
  const onError = (err: any) => { setSelectedId(undefined); toast.show(err?.response?.data?.message ?? t("transport.tryAgain")); };
  const result = { onError, onSuccess: () => { toast.show(t("transport.updated")); setSelectedId(undefined); } };
  const refresh = () => { void eventQuery.refetch(); if (isGoing) void vehiclesQuery.refetch(); };
  const openForm = (offer?: EventVehicleOffer) => { setSelectedId(undefined); setEditing(offer); setOfferOpen(true); };
  const confirmCancel = (offer: EventVehicleOffer, seatId: number, rejecting = false) => {
    setSelectedId(undefined);
    setDecision({
      title: t(rejecting ? "transport.rejectSeatTitle" : "transport.cancelSeat"),
      message: t(rejecting ? "transport.rejectExplanation" : "transport.cancelExplanation"),
      label: t(rejecting ? "transport.reject" : "transport.cancelSeat"),
      run: () => cancelSeat.mutate({ offerId: offer.id, seatId }, result),
    });
  };
  let sentence = t("transport.situationNone");
  if (situation.kind === "driver") sentence = `${t("transport.situationDriver", { count: situation.passengers })} ${t("transport.driverSeatsLeft", { count: situation.available })}`;
  else if (situation.kind !== "none") {
    const offer = situation.offer;
    sentence = t(({ confirmed: "transport.situationconfirmed", requested: "transport.situationrequested", cancelled: "transport.situationcancelled" } as const)[situation.kind], { name: offer.driver.first_name || t("transport.thisDriver") });
    if (situation.kind === "confirmed") {
      if (offer.pickup_time) sentence += closeSentence(t("transport.leavesAt", { time: formatClock(offer.pickup_time, i18n.language) }));
      if (offer.pickup_location) sentence += t("transport.fromPoint", { point: offer.pickup_location });
    }
  }
  return <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
    <ScreenHeader back title={t("transport.title")} subtitle={event?.title} size="compact" />
    {eventQuery.isLoading ? <SkeletonRows style={styles.content} /> : eventQuery.isError || !event ? <LoadErrorState onRetry={refresh} /> : !event.requires_transport ?
      <EmptyState style={styles.content} title={t("transport.noTransport")} actionLabel={t("common.back")} onAction={() => router.back()} /> : !isGoing ?
      <EmptyState style={styles.content} title={t("transport.mustConfirm")} actionLabel={t("transport.viewEvent")} onAction={() => router.back()} /> :
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={vehiclesQuery.isRefetching} onRefresh={refresh} tintColor={c.brand} />}>
        {vehiclesQuery.isLoading ? <SkeletonRows /> : vehiclesQuery.isError ? <LoadErrorState onRetry={refresh} /> : <>
          <Text style={styles.situation}>{sentence}</Text>
          <Text style={styles.detail}>{t("transport.groupSentence", { count: transportCount(offers), total: event.attendee_count })}</Text>
          {event.has_ended && <Text style={styles.detail}>{t("transport.ended")}</Text>}
          {!!offers.length && !event.has_ended && <Button title={t("transport.offerSeat")} variant="secondary" onPress={() => openForm()} style={styles.alternative} />}
          {offers.filter((offer) => offer.is_mine).map((offer) => <View key={offer.id}>
            <OfferRow offer={offer} onPress={() => setSelectedId(offer.id)} />
            <DriverRequests offer={offer} disabled={busy || event.has_ended} onApprove={(seat) => approveSeat.mutate({ offerId: offer.id, seatId: seat.id }, result)} onReject={(seat) => confirmCancel(offer, seat.id, true)} />
          </View>)}
          {groupOffers(offers.filter((offer) => !offer.is_mine)).map((group) => <View key={group.point}>
            <Text style={styles.section} accessibilityRole="header">{group.point || t("transport.noPickup")}</Text>
            {group.offers.map((offer) => <OfferRow key={offer.id} offer={offer} onPress={() => setSelectedId(offer.id)} />)}
          </View>)}
          {!offers.length && <>
            <EmptyState title={t("transport.noneOffer")} />
            {!event.has_ended && <Button title={t("transport.offerSeat")} onPress={() => openForm()} />}
          </>}
        </>}
      </ScrollView>}
    <OfferDetailSheet offer={selected} onClose={() => setSelectedId(undefined)} pending={busy} ended={!!event?.has_ended} hasRide={hasRide}
      onTake={() => selected && takeSeat.mutate(selected.id, result)}
      onCancel={() => selected?.my_seat && confirmCancel(selected, selected.my_seat.id)}
      onEdit={() => selected && openForm(selected)}
      onWithdraw={() => { if (!selected) return; const offer = selected; setSelectedId(undefined); setDecision({ title: t("transport.deactivateTitle"), message: t("transport.deactivateMessage"), label: t("transport.deactivate"), run: () => deactivateOffer.mutate(offer.id, result) }); }} />
    {offerOpen && <OfferSheet key={`${offerOpen}-${editing?.id ?? "new"}`} visible={offerOpen} onClose={() => setOfferOpen(false)} existing={editing} slug={slug!} eventStartsAt={event?.starts_at ?? null} />}
    <ConfirmSheet visible={!!decision} onClose={() => setDecision(undefined)} title={decision?.title ?? ""} message={decision?.message ?? ""} confirmLabel={decision?.label ?? ""} confirmVariant="inverse" onConfirm={() => { const run = decision?.run; setDecision(undefined); run?.(); }} />
  </SafeAreaView>;
}

const makeStyles = (c: ThemeTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.background },
  content: { paddingHorizontal: spacing.screen, paddingBottom: spacing["3xl"], gap: spacing.md },
  situation: { ...textStyles.labelLarge, color: c.textPrimary },
  detail: { ...textStyles.paragraphMedium, color: c.textSecondary },
  section: { ...textStyles.labelLarge, color: c.textPrimary, marginTop: spacing.xl },
  alternative: { alignSelf: "flex-start", marginVertical: spacing.sm },
});
