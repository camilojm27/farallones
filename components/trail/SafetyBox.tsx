import { useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, Card, Input, Notice } from "../ui";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { askSafety, MAX_QUESTION_LENGTH, type SafetyAnswer, type SafetyField } from "../../lib/ai/safetyQuery";
import { callUrl, internationalNumber } from "../../utils/phone";
import { trailAiError } from "./RollCallBox";
import type { TrailAttendee } from "../../types";
import type { ThemeTokens } from "../../theme";

export const SAFETY_FIELD_LABEL: Record<SafetyField, string> = {
  allergies: "profile.fields.allergies.label",
  blood_type: "profile.fields.blood_type.label",
  emergency_contact: "profile.fields.emergency_contact.label",
  phone: "trail.safety.phone",
  health_coverage: "profile.fields.health_coverage.label",
};

/**
 * FARA-73 — a safety question answered from the pack on the phone. The
 * model only says what is asked; every value shown is the stored one.
 */
export function SafetyBox({ attendees, onContactError }: { attendees: TrailAttendee[]; onContactError: () => void }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<SafetyAnswer | null>(null);
  const countryOf = new Map(attendees.map((a) => [a.attendee_id, a.country_code]));

  const ask = async () => {
    setAsking(true);
    setError(null);
    setAnswer(null);
    try {
      setAnswer((await askSafety(question, attendees)).answer);
    } catch (e) {
      setError(trailAiError(e));
    } finally {
      setAsking(false);
    }
  };

  return (
    <View style={styles.box}>
      <Input
        label={t("trail.safety.label")}
        hint={t("trail.safety.hint")}
        placeholder={t("trail.safety.placeholder")}
        value={question}
        onChangeText={setQuestion}
        maxLength={MAX_QUESTION_LENGTH}
        returnKeyType="search"
        onSubmitEditing={() => question.trim() && void ask()}
      />
      <Button title={t("trail.safety.ask")} variant="secondary" onPress={() => void ask()} loading={asking} disabled={!question.trim()} />
      {error ? <Notice kind="negative" message={t(error)} /> : null}

      {answer?.kind === "not_understood" ? <Notice kind="info" message={t("trail.safety.notUnderstood")} /> : null}
      {answer?.kind === "unknown_person" ? <Notice kind="info" message={t("trail.safety.unknownPerson", { name: answer.mention })} /> : null}
      {answer?.kind === "rows" ? (
        <Card variant="outlined" style={styles.answer}>
          <Text style={styles.title} accessibilityRole="header">
            {answer.bloodType ? t("trail.safety.bloodTypeTitle", { type: answer.bloodType }) : t(SAFETY_FIELD_LABEL[answer.field])}
          </Text>
          {answer.rows.length === 0 ? (
            <Text style={styles.hint}>
              {answer.field === "allergies"
                ? t("trail.safety.noAllergies")
                : answer.bloodType
                  ? t("trail.safety.noBloodType", { type: answer.bloodType })
                  : t("trail.safety.empty")}
            </Text>
          ) : (
            answer.rows.map((row) => {
              const number = row.phone ? internationalNumber(row.phone, countryOf.get(row.attendeeId)) : "";
              return (
                <View key={row.attendeeId} style={styles.row}>
                  <View style={styles.rowText}>
                    <Text style={styles.name}>{row.name}</Text>
                    <Text style={row.value ? styles.value : styles.hint}>{row.value ?? t("trail.safety.notShared")}</Text>
                  </View>
                  {number ? (
                    <Button
                      title={t("trail.safety.call")}
                      variant="ghost"
                      size="small"
                      icon="call-outline"
                      onPress={() => void Linking.openURL(callUrl(number)).catch(onContactError)}
                    />
                  ) : null}
                </View>
              );
            })
          )}
          {answer.withoutData > 0 ? <Text style={styles.hint}>{t("trail.safety.othersNone", { count: answer.withoutData })}</Text> : null}
          <Text style={styles.source}>{t("trail.safety.source")}</Text>
        </Card>
      ) : null}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    box: { gap: spacing.md },
    answer: { gap: spacing.sm },
    title: { ...textStyles.labelLarge, color: c.textPrimary },
    row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: c.border },
    rowText: { flex: 1, gap: 2 },
    name: { ...textStyles.labelMedium, color: c.textPrimary },
    value: { ...textStyles.paragraphMedium, color: c.textPrimary },
    hint: { ...textStyles.paragraphSmall, color: c.textSecondary },
    source: { ...textStyles.paragraphXSmall, color: c.textSecondary, marginTop: spacing.sm },
  });
