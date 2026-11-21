import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Icon } from "../ui/Icon";
import { Avatar, Badge, Button, Sheet } from "../ui";
import { SeatTicks } from "../brand";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { attendanceLabel } from "../../utils/labels";
import { attendeeSample, peopleCount } from "../../utils/eventPresentation";
import type { EventDetail } from "../../types";
import type { ThemeTokens } from "../../theme";
import { makeFactStyles } from "./FactRow";
import type { RosterRow } from "./roster";

/**
 * The people row: "Van 16 de 20", a sample of names and the seat marks.
 * Tapping it opens "Quién va" for everyone.
 */
export function PeopleRow({
  event,
  roster,
  onPress,
}: {
  event: Pick<EventDetail, "attendee_count" | "capacity">;
  roster: RosterRow[];
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const fact = useThemedStyles(makeFactStyles);
  const styles = useThemedStyles(makeStyles);
  const count = peopleCount(event, t);
  const sample = attendeeSample(roster.map((a) => a.name), event.attendee_count, t);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[count, sample].filter(Boolean).join(". ")}
      accessibilityHint={t("eventDetail.whoIsGoing")}
      style={({ pressed }) => [fact.row, pressed && fact.pressed]}
    >
      <View style={styles.head}>
        <Text style={fact.title}>{count}</Text>
        <View style={styles.sampleWrap}>
          {!!sample && (
            <Text style={styles.sample} numberOfLines={1}>
              {sample}
            </Text>
          )}
          <Icon name="chevron-forward" size={18} color={c.textMuted} />
        </View>
      </View>
      <SeatTicks taken={event.attendee_count} capacity={event.capacity} />
    </Pressable>
  );
}

/**
 * "Quién va": the names the screen already loaded (first name and initial
 * for most viewers). Reviewers also get the way to the full list.
 */
export function PeopleSheet({
  visible,
  onClose,
  roster,
  onOpenFullList,
}: {
  visible: boolean;
  onClose: () => void;
  roster: RosterRow[];
  /** Present for reviewers only. */
  onOpenFullList?: () => void;
}) {
  const { t } = useTranslation();
  const fact = useThemedStyles(makeFactStyles);
  const styles = useThemedStyles(makeStyles);

  return (
    <Sheet visible={visible} onClose={onClose} title={t("eventDetail.whoIsGoing")}>
      {roster.length === 0 ? (
        <Text style={[fact.detail, styles.empty]}>{t("eventCard.nobodyYet")}</Text>
      ) : (
        roster.map((a, index) => (
          <View key={a.id} style={[styles.person, index < roster.length - 1 && styles.personDivider]}>
            <Avatar name={a.name ?? undefined} size={40} />
            <Text style={[fact.title, styles.personName]} numberOfLines={1}>
              {a.name ?? t("event.userFallback")}
            </Text>
            {a.status === "maybe" && <Badge label={attendanceLabel(a.status)} />}
          </View>
        ))
      )}
      {onOpenFullList && (
        <Button
          title={t("event.seeFullList")}
          variant="secondary"
          size="medium"
          onPress={() => {
            onClose();
            onOpenFullList();
          }}
          style={styles.fullList}
        />
      )}
      <View style={styles.spacer} />
    </Sheet>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    head: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
    },
    sampleWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      flexShrink: 1,
    },
    sample: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
      flexShrink: 1,
      textAlign: "right",
    },
    person: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      minHeight: 56,
    },
    personDivider: {
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    personName: {
      flex: 1,
    },
    empty: {
      paddingVertical: spacing.md,
    },
    fullList: {
      marginTop: spacing.lg,
    },
    spacer: {
      height: spacing.xl,
    },
  });
