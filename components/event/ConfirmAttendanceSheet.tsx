import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, Notice, Sheet } from "../ui";
import { DateBlock } from "../brand";
import { DISPLAY_MAX_FONT_SCALE, textStyles } from "../../constants/typography";
import { radii } from "../../constants/radii";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { formatWeekdayClock, satisfiedRows } from "../../utils/eventPresentation";
import type { RegistrationRequirement } from "../../types";
import type { ThemeTokens } from "../../theme";
import { makeFactStyles } from "./FactRow";

interface ConfirmAttendanceSheetProps {
  visible: boolean;
  onClose: () => void;
  startsAt: string;
  place: string | null;
  requirements: RegistrationRequirement[];
  joinsWaitlist: boolean;
  submitting: boolean;
  /** Registers, or, with fields still missing, goes to the form screen. */
  onConfirm: () => void;
  onChangeData: () => void;
}

/**
 * Confirm attendance (guide, section 7, "Hojas en lugar de alertas"): what
 * and when, the data only the organizers will see, and the one action. With
 * fields still missing the action leads to the form instead.
 */
export function ConfirmAttendanceSheet({
  visible,
  onClose,
  startsAt,
  place,
  requirements,
  joinsWaitlist,
  submitting,
  onConfirm,
  onChangeData,
}: ConfirmAttendanceSheetProps) {
  const { t, i18n } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  const fact = useThemedStyles(makeFactStyles);
  const missing = requirements.filter((r) => !r.already_satisfied).length;
  const when = formatWeekdayClock(startsAt, i18n.language);

  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={styles.body}>
        <View style={styles.head}>
          <DateBlock iso={startsAt} size="poster" tone="action" />
          <View style={fact.body}>
            <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}>
              {joinsWaitlist ? t("eventDetail.confirmWaitlistTitle") : t("eventDetail.confirmTitle")}
            </Text>
            <Text style={fact.detail}>
              {place ? t("eventDetail.whenWhere", { when, place }) : t("eventDetail.whenOnly", { when })}
            </Text>
          </View>
        </View>

        {joinsWaitlist && <Notice kind="info" message={t("eventRegister.waitlistNotice")} />}

        {missing > 0 ? (
          <Text style={styles.text}>{t("eventDetail.confirmMissing", { count: missing })}</Text>
        ) : requirements.length > 0 ? (
          <View style={styles.privacyBox}>
            <Text style={fact.title}>{t("eventDetail.confirmPrivacyTitle")}</Text>
            <View style={styles.rows}>
              {satisfiedRows(requirements).map((row) => (
                <View key={row.key} style={styles.privacyRow}>
                  <Text style={styles.privacyLabel}>{row.label}</Text>
                  {!!row.value && <Text style={styles.privacyValue}>{row.value}</Text>}
                </View>
              ))}
            </View>
            <Text style={styles.privacyNote}>{t("eventDetail.confirmPrivacyNote")}</Text>
          </View>
        ) : (
          <Text style={styles.text}>{t("eventDetail.confirmNameOnly")}</Text>
        )}

        <View style={styles.rows}>
          <Button
            title={
              missing > 0
                ? t("eventDetail.completeData")
                : joinsWaitlist
                  ? t("event.joinWaitlist")
                  : t("eventDetail.confirmAction")
            }
            onPress={onConfirm}
            loading={submitting}
          />
          {missing === 0 && (
            <Button title={t("eventDetail.changeData")} variant="ghost" size="medium" onPress={onChangeData} />
          )}
        </View>
      </View>
    </Sheet>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    body: {
      gap: 18,
      paddingBottom: spacing.lg,
    },
    head: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    title: {
      ...textStyles.headingXSmall,
      color: c.textPrimary,
    },
    text: {
      ...textStyles.paragraphMedium,
      color: c.textPrimary,
    },
    rows: {
      gap: spacing.sm,
    },
    privacyBox: {
      backgroundColor: c.surfaceMuted,
      borderRadius: radii.card,
      paddingHorizontal: 18,
      paddingVertical: spacing.lg,
      gap: 10,
    },
    privacyRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: spacing.md,
    },
    privacyLabel: {
      ...textStyles.paragraphSmall,
      fontSize: 15,
      color: c.textSecondary,
      flexShrink: 0,
    },
    privacyValue: {
      ...textStyles.paragraphSmall,
      fontSize: 15,
      color: c.textPrimary,
      flex: 1,
      textAlign: "right",
    },
    privacyNote: {
      ...textStyles.paragraphXSmall,
      color: c.textSecondary,
    },
  });
