import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Avatar, IconButton } from "../ui";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { callUrl, internationalNumber, whatsAppUrl } from "../../utils/phone";
import type { TrailAttendee } from "../../types";
import type { ThemeTokens } from "../../theme";

export const trailName = (attendee: Pick<TrailAttendee, "first_name" | "last_name">) =>
  [attendee.first_name, attendee.last_name].filter(Boolean).join(" ").trim();

/**
 * The state of one person in the roll call, in words and in color: "Falta"
 * in `dangerText`, "Llegó" in `successText`. The word carries the state; the
 * color only backs it up (guide, section 11).
 */
export function AttendanceText({ attended }: { attended: boolean | null }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  if (attended === false) return <Text style={styles.missing}>{t("trail.status.missing")}</Text>;
  if (attended === true) return <Text style={styles.here}>{t("trail.status.here")}</Text>;
  return <Text style={styles.unmarked}>{t("trail.status.unmarked")}</Text>;
}

/**
 * One row of the trail list. Whoever is missing gets call and WhatsApp
 * right on the row; everyone else a quick "arrived" toggle. The row opens
 * the person's sheet.
 */
export function TrailPersonRow({
  attendee,
  attended,
  onOpen,
  onToggleHere,
  onContactError,
}: {
  attendee: TrailAttendee;
  attended: boolean | null;
  onOpen: () => void;
  onToggleHere: () => void;
  onContactError: () => void;
}) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const name = trailName(attendee);
  const number = internationalNumber(attendee.phone_number, attendee.country_code);
  const open = (url: string) => Linking.openURL(url).catch(onContactError);
  const stateLabel = t(attended === false ? "trail.status.missing" : attended === true ? "trail.status.here" : "trail.status.unmarked");

  return (
    // The row's actions sit beside the pressable area, never inside it (no button in a button).
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}. ${stateLabel}`}
        accessibilityHint={t("trail.row.openHint")}
        onPress={onOpen}
        style={({ pressed }) => [styles.open, pressed && styles.pressed]}
      >
        <Avatar name={name} size={44} />
        <View style={styles.info}>
          <Text style={styles.name}>{name}</Text>
          <AttendanceText attended={attended} />
        </View>
      </Pressable>
      {attended === false ? (
        number ? (
          <View style={styles.actions}>
            <IconButton icon="call-outline" size={44} variant="filled" accessibilityLabel={t("trail.row.call", { name })} onPress={() => void open(callUrl(number))} />
            <IconButton icon="chatbubble-outline" size={44} variant="filled" accessibilityLabel={t("trail.row.whatsapp", { name })} onPress={() => void open(whatsAppUrl(number))} />
          </View>
        ) : null
      ) : (
        <IconButton
          icon={attended ? "checkmark-circle" : "checkmark-circle-outline"}
          size={44}
          variant="plain"
          color={attended ? c.successText : c.textMuted}
          accessibilityLabel={t(attended ? "trail.row.unmarkHere" : "trail.row.markHere", { name })}
          onPress={onToggleHere}
        />
      )}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      paddingVertical: spacing.md,
      minHeight: 64,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    open: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 48 },
    pressed: { backgroundColor: c.surfaceMuted },
    info: { flex: 1, gap: 2 },
    name: { ...textStyles.labelMedium, color: c.textPrimary },
    actions: { flexDirection: "row", gap: spacing.sm },
    missing: { ...textStyles.labelSmall, color: c.dangerText },
    here: { ...textStyles.labelSmall, color: c.successText },
    unmarked: { ...textStyles.paragraphSmall, color: c.textSecondary },
  });
