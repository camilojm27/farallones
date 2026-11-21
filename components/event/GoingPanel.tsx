import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button } from "../ui";
import { TicketCard } from "../brand";
import { DISPLAY_MAX_FONT_SCALE, fonts, textStyles } from "../../constants/typography";
import { radii } from "../../constants/radii";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { formatClock } from "../../utils/eventPresentation";
import type { EventDetail } from "../../types";
import type { ThemeTokens } from "../../theme";
import { makeFactStyles, TextAction } from "./FactRow";
import { PANEL_OVERLAP } from "./EventPoster";

interface GoingPanelProps {
  event: EventDetail;
  place: string | null;
  virtualLink: string | null;
  /** Null when there is nothing to search for in a maps app. */
  onOpenMaps: (() => void) | null;
  onOpenVirtual: () => void;
  /** Opens the ride screen; `offer` goes straight to offering seats. */
  onTransport: (mode?: "offer") => void;
  /** Present only when the event has a public link. */
  onShare?: () => void;
  onAddToCalendar: () => void;
  onChangeAnswer: () => void;
  changing: boolean;
}

/**
 * "Already going" (guide, section 6): a Noche panel under the poster with
 * the paper ticket, the ride card when the event coordinates transport, and
 * the follow-up actions.
 */
export function GoingPanel({
  event,
  place,
  virtualLink,
  onOpenMaps,
  onOpenVirtual,
  onTransport,
  onShare,
  onAddToCalendar,
  onChangeAnswer,
  changing,
}: GoingPanelProps) {
  const { t, i18n } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  const fact = useThemedStyles(makeFactStyles);

  return (
    <View style={styles.panel}>
      <TicketCard
        top={
          <View style={styles.ticketRow}>
            <View style={fact.body}>
              <Text style={styles.label}>{t("event.attendees")}</Text>
              <Text style={styles.figure} maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}>
                {event.capacity
                  ? t("eventDetail.countOf", { count: event.attendee_count, capacity: event.capacity })
                  : event.attendee_count}
              </Text>
            </View>
            <View style={styles.alignEnd}>
              <Text style={styles.label}>{t("eventDetail.departure")}</Text>
              <Text style={styles.time}>{formatClock(event.starts_at, i18n.language)}</Text>
            </View>
          </View>
        }
        bottom={
          place ? (
            <View style={styles.ticketRow}>
              <View style={fact.body}>
                <Text style={fact.title}>{place}</Text>
                <Text style={fact.detail}>{t("eventDetail.meetingPoint")}</Text>
              </View>
              {onOpenMaps && <TextAction label={t("eventDetail.directions")} onPress={onOpenMaps} />}
            </View>
          ) : virtualLink ? (
            <Pressable onPress={onOpenVirtual} accessibilityRole="link" style={styles.ticketRow}>
              <View style={fact.body}>
                <Text style={fact.title}>{t("event.virtualLink")}</Text>
                <Text style={fact.detail} numberOfLines={1}>
                  {virtualLink}
                </Text>
              </View>
            </Pressable>
          ) : undefined
        }
      />

      {event.requires_transport && (
        <View style={styles.rideCard}>
          <View style={styles.rideText}>
            <Text style={styles.rideTitle}>{t("eventDetail.howDoYouGet")}</Text>
            <Text style={styles.rideHint}>{t("eventDetail.howDoYouGetHint")}</Text>
          </View>
          <View style={styles.buttonRow}>
            <Button title={t("eventDetail.needRide")} size="medium" onPress={() => onTransport()} style={styles.flex} />
            <Button
              title={t("eventDetail.offerRide")}
              size="medium"
              variant="ghost"
              onPress={() => onTransport("offer")}
              style={[styles.flex, styles.outlined]}
              textStyle={styles.onNightText}
            />
          </View>
        </View>
      )}

      <View style={styles.buttonRow}>
        <Button
          title={t("eventDetail.addToCalendar")}
          icon="calendar-outline"
          size="medium"
          variant="night"
          onPress={onAddToCalendar}
          style={styles.flex}
        />
        {onShare && (
          <Button
            title={t("eventDetail.invite")}
            icon="share-outline"
            size="medium"
            variant="night"
            onPress={onShare}
            style={styles.flex}
          />
        )}
      </View>
      <Button
        title={t("eventDetail.changeAnswer")}
        size="medium"
        variant="ghost"
        onPress={onChangeAnswer}
        loading={changing}
        textStyle={styles.onNightMutedText}
      />
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    panel: {
      marginTop: -PANEL_OVERLAP,
      backgroundColor: c.night,
      borderTopLeftRadius: radii.sheet,
      borderTopRightRadius: radii.sheet,
      paddingHorizontal: 20,
      paddingTop: 52,
      paddingBottom: spacing["2xl"],
      gap: 14,
    },
    flex: {
      flex: 1,
    },
    alignEnd: {
      alignItems: "flex-end",
    },
    ticketRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: spacing.md,
    },
    label: {
      ...textStyles.paragraphXSmall,
      color: c.textSecondary,
    },
    figure: {
      fontFamily: fonts.display,
      fontSize: 28,
      lineHeight: 30,
      letterSpacing: -0.6,
      color: c.textPrimary,
    },
    time: {
      ...textStyles.labelLarge,
      fontSize: 18,
      color: c.textPrimary,
    },
    rideCard: {
      backgroundColor: c.nightRaised,
      borderRadius: radii.card,
      paddingHorizontal: 20,
      paddingVertical: 18,
      gap: spacing.md,
    },
    rideText: {
      gap: 2,
    },
    rideTitle: {
      ...textStyles.labelLarge,
      color: c.onNight,
    },
    rideHint: {
      ...textStyles.paragraphSmall,
      color: c.onNightMuted,
    },
    buttonRow: {
      flexDirection: "row",
      gap: spacing.sm,
    },
    outlined: {
      borderWidth: 1.5,
      borderColor: c.onNightMuted,
    },
    raised: {
      backgroundColor: c.nightRaised,
    },
    onNightMutedText: {
      color: c.onNightMuted,
    },
    onNightText: {
      color: c.onNight,
    },
  });
