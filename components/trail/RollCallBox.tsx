import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, Card, Input, Notice } from "../ui";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { AiError, type AiErrorCode } from "../../lib/ai";
import { MAX_ROLL_CALL_LENGTH, proposeMarks, readRollCall, type Marks, type RollCallReading } from "../../lib/ai/rollCall";
import { AttendanceText, trailName } from "./TrailPersonRow";
import type { TrailAttendee } from "../../types";
import type { ThemeTokens } from "../../theme";

/** Errors the phone model can give in the roll call; no cloud ones, it never goes there. */
export const TRAIL_AI_ERROR: Partial<Record<AiErrorCode, string>> = {
  on_device_unavailable: "trail.ai.errors.unavailable",
  not_supported: "trail.ai.errors.unavailable",
  invalid_format: "trail.ai.errors.invalidFormat",
  invalid_request: "trail.ai.errors.invalidRequest",
  busy: "trail.ai.errors.busy",
};
export const trailAiError = (e: unknown) => TRAIL_AI_ERROR[e instanceof AiError ? e.code : "unknown"] ?? "trail.ai.errors.unknown";

interface Review {
  reading: RollCallReading;
  proposal: Marks;
  /** For each ambiguous mention, who the organizer picked. */
  picked: Record<number, number>;
  ms: number;
}

/**
 * FARA-73 — the roll call in one sentence. The phone model reads it; the
 * result is always shown to confirm, each person can be flipped by hand, and
 * a name that fits two people asks which one. Nothing is saved until
 * "Guardar llamado a lista".
 */
export function RollCallBox({
  attendees,
  current,
  onSave,
}: {
  attendees: TrailAttendee[];
  current: Marks;
  onSave: (changes: Marks) => Promise<void>;
}) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  const [sentence, setSentence] = useState("");
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const roster = attendees.map((a) => ({ id: a.attendee_id, firstName: a.first_name, lastName: a.last_name }));
  const byId = new Map(attendees.map((a) => [a.attendee_id, a]));

  const read = async () => {
    setReading(true);
    setError(null);
    setReview(null);
    try {
      const result = await readRollCall(sentence, roster);
      setReview({ reading: result.reading, proposal: proposeMarks(result.reading, roster, current), picked: {}, ms: result.ms });
    } catch (e) {
      setError(trailAiError(e));
    } finally {
      setReading(false);
    }
  };

  const flip = (id: number) =>
    setReview((r) => (r ? { ...r, proposal: { ...r.proposal, [id]: r.proposal[id] === false ? true : false } } : r));

  const pick = (index: number, id: number, attended: boolean) =>
    setReview((r) => {
      if (!r) return r;
      const previous = r.picked[index];
      const proposal = { ...r.proposal };
      // Undo the previous pick back to what "everyone else" said, then apply the new one.
      if (previous !== undefined) proposal[previous] = r.reading.rest ? r.reading.rest === "present" : current[previous] ?? null;
      proposal[id] = attended;
      return { ...r, proposal, picked: { ...r.picked, [index]: id } };
    });

  const changed = review
    ? attendees
        .filter((a) => (review.proposal[a.attendee_id] ?? null) !== (current[a.attendee_id] ?? null))
        // Missing people first: they are what the organizer acts on.
        .sort((a, b) => Number(review.proposal[a.attendee_id] !== false) - Number(review.proposal[b.attendee_id] !== false))
    : [];
  const unpicked = review ? review.reading.ambiguous.filter((_, index) => review.picked[index] === undefined).length : 0;

  const save = async () => {
    if (!review) return;
    setSaving(true);
    try {
      const changes: Marks = {};
      for (const a of changed) changes[a.attendee_id] = review.proposal[a.attendee_id] ?? null;
      await onSave(changes);
      setReview(null);
      setSentence("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.box}>
      <Input
        label={t("trail.rollCall.label")}
        hint={t("trail.rollCall.hint")}
        placeholder={t("trail.rollCall.placeholder")}
        value={sentence}
        onChangeText={setSentence}
        maxLength={MAX_ROLL_CALL_LENGTH}
        multiline
        style={styles.input}
      />
      <Button title={t("trail.rollCall.read")} onPress={() => void read()} loading={reading} disabled={!sentence.trim() || saving} />
      {error ? <Notice kind="negative" message={t(error)} /> : null}

      {review ? (
        <Card variant="outlined" style={styles.review}>
          <Text style={styles.reviewTitle} accessibilityRole="header">
            {t("trail.rollCall.reviewTitle")}
          </Text>
          <Text style={styles.source}>{t("trail.ai.onDevice", { seconds: (review.ms / 1000).toFixed(1) })}</Text>

          {review.reading.ambiguous.map((mention, index) => (
            <View key={`${mention.mention}-${index}`} style={styles.question}>
              <Text style={styles.questionText}>
                {t(mention.attended ? "trail.rollCall.whichHere" : "trail.rollCall.whichMissing", { name: mention.mention })}
              </Text>
              <View style={styles.choices}>
                {mention.ids.map((id) => {
                  const selected = review.picked[index] === id;
                  return (
                    <Pressable
                      key={id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      onPress={() => pick(index, id, mention.attended)}
                      style={[styles.choice, selected && styles.choiceSelected]}
                    >
                      <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{trailName(byId.get(id)!)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}

          {review.reading.unknown.map((mention) => (
            <Text key={mention.mention} style={styles.unknown}>
              {t("trail.rollCall.unknown", { name: mention.mention })}
            </Text>
          ))}

          {changed.length ? (
            <View>
              <Text style={styles.hint}>{t("trail.rollCall.changeHint")}</Text>
              {changed.map((a) => (
                <Pressable
                  key={a.attendee_id}
                  accessibilityRole="button"
                  accessibilityHint={t("trail.rollCall.flipHint")}
                  onPress={() => flip(a.attendee_id)}
                  style={({ pressed }) => [styles.change, pressed && styles.pressed]}
                >
                  <Text style={styles.changeName}>{trailName(a)}</Text>
                  <AttendanceText attended={review.proposal[a.attendee_id] ?? null} />
                </Pressable>
              ))}
            </View>
          ) : !review.reading.ambiguous.length ? (
            <Text style={styles.hint}>{t("trail.rollCall.nothing")}</Text>
          ) : null}

          <View style={styles.reviewActions}>
            <Button
              title={t("trail.rollCall.save", { count: changed.length })}
              variant="night"
              onPress={() => void save()}
              loading={saving}
              disabled={!changed.length || unpicked > 0}
            />
            <Button title={t("trail.rollCall.discard")} variant="ghost" onPress={() => setReview(null)} disabled={saving} />
          </View>
          {unpicked > 0 ? <Text style={styles.hint}>{t("trail.rollCall.pickFirst")}</Text> : null}
        </Card>
      ) : null}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    box: { gap: spacing.md },
    input: { minHeight: 72, textAlignVertical: "top" },
    review: { gap: spacing.md },
    reviewTitle: { ...textStyles.labelLarge, color: c.textPrimary },
    source: { ...textStyles.paragraphXSmall, color: c.textSecondary },
    hint: { ...textStyles.paragraphSmall, color: c.textSecondary },
    question: { gap: spacing.sm },
    questionText: { ...textStyles.labelMedium, color: c.textPrimary },
    choices: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
    choice: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.lg, borderRadius: radii.pill, backgroundColor: c.surfaceMuted },
    choiceSelected: { backgroundColor: c.inverseSurface },
    choiceText: { ...textStyles.labelSmall, color: c.textPrimary },
    choiceTextSelected: { color: c.onInverseSurface },
    unknown: { ...textStyles.paragraphSmall, color: c.textPrimary },
    change: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
      minHeight: 48,
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    pressed: { backgroundColor: c.surfaceMuted },
    changeName: { ...textStyles.labelMedium, color: c.textPrimary, flex: 1 },
    reviewActions: { gap: spacing.sm },
  });
