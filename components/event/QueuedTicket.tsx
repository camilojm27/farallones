import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Button } from "../ui";
import { TicketCard } from "../brand";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { EventDetail } from "../../types";
import type { ThemeTokens } from "../../theme";
import { makeFactStyles, TextAction } from "./FactRow";

/** The sentence for a registration the organizer still holds. */
export function statusNote(status: string, t: TFunction): string {
  const map: Record<string, string> = {
    pending_approval: t("event.notePending"),
    waitlist: t("event.noteWaitlist"),
    rejected: t("event.noteRejected"),
  };
  return map[status] ?? t("event.noteDefault");
}

/**
 * Waitlist, pending approval or pending verification: a paper ticket with
 * what is happening and the way out (leave the waitlist, cancel, or change
 * the answer while the organizer verifies).
 */
export function QueuedTicket({
  registration,
  busy,
  onWithdraw,
  onChangeAnswer,
}: {
  registration: NonNullable<EventDetail["registration"]>;
  busy: boolean;
  onWithdraw: () => void;
  /** Present when the answer can still be changed. */
  onChangeAnswer?: () => void;
}) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const fact = useThemedStyles(makeFactStyles);
  const styles = useThemedStyles(makeStyles);
  const verifying = registration.verification_status === "pending_verification";

  return (
    <TicketCard
      notchColor={c.background}
      style={styles.ticket}
      top={
        verifying ? (
          <View style={styles.gap}>
            <Text style={fact.title}>{t("event.verifyPending")}</Text>
            <Text style={fact.detail}>{t("event.verifyPendingDesc")}</Text>
          </View>
        ) : (
          <Text style={fact.title}>
            {registration.status === "waitlist" && registration.waitlist_position
              ? t("event.noteWaitlistPlace", { position: registration.waitlist_position })
              : statusNote(registration.status, t)}
          </Text>
        )
      }
      bottom={
        verifying ? (
          onChangeAnswer ? <TextAction label={t("eventDetail.changeAnswer")} onPress={onChangeAnswer} /> : undefined
        ) : (
          <Button
            title={registration.status === "waitlist" ? t("event.leaveWaitlist") : t("event.cancelRegistration")}
            onPress={onWithdraw}
            variant="secondary"
            size="medium"
            loading={busy}
          />
        )
      }
    />
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    ticket: {
      // Clears the stamp that hangs off the poster's corner.
      marginTop: spacing['3xl'],
      borderWidth: 1,
      borderColor: c.border,
    },
    gap: {
      gap: spacing.xs,
    },
  });
