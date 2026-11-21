import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Avatar, Badge, Button, Card } from "../ui";
import { ExtraDataList } from "../ExtraDataList";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { EventAttendee } from "../../types";
import { makeFactStyles } from "./FactRow";

/** An attendee waiting for an organizer: who, why, the data they sent, and the two decisions. */
export function ReviewAttendeeCard({
  attendee,
  loading,
  onApprove,
  onReject,
  canApprove,
  canReject,
}: {
  attendee: EventAttendee;
  loading: boolean;
  onApprove: () => void;
  onReject: () => void;
  canApprove: boolean;
  canReject: boolean;
}) {
  const { t } = useTranslation();
  const fact = useThemedStyles(makeFactStyles);
  const name = attendee.user
    ? `${attendee.user.first_name} ${attendee.user.last_name}`.trim()
    : t("event.userFallback");
  const reason =
    attendee.status === "pending_approval"
      ? t("event.reviewPendingApproval")
      : t("event.reviewPendingVerification");

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Avatar name={name} size={40} />
        <View style={fact.body}>
          <Text style={fact.title}>{name || t("event.userFallback")}</Text>
          {attendee.user?.email ? <Text style={fact.detail}>{attendee.user.email}</Text> : null}
        </View>
      </View>
      <Badge label={reason} variant="warning" />
      <ExtraDataList data={attendee.extra_data} />
      <View style={styles.actions}>
        <Button
          title={t("event.reject")}
          variant="secondary"
          size="small"
          style={styles.flex}
          onPress={onReject}
          disabled={loading || !canReject}
        />
        <Button
          title={t("event.approve")}
          variant="inverse"
          size="small"
          style={styles.flex}
          onPress={onApprove}
          disabled={loading || !canApprove}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
