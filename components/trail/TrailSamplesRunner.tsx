import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, Card, SectionHeader } from "../ui";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { AiError, type AiErrorCode } from "../../lib/ai";
import { readRollCall } from "../../lib/ai/rollCall";
import { readSafetyQuery } from "../../lib/ai/safetyQuery";
import {
  checkRollCall,
  checkSafety,
  ROLL_CALL_SAMPLES,
  SAFETY_SAMPLES,
  SAMPLE_ROSTER,
  type RollCallCheck,
  type RollCallFailure,
  type SafetyFailure,
} from "../../lib/ai/trailSamples";
import type { ThemeTokens } from "../../theme";

/**
 * FARA-73 — AI diagnostics for Modo Sendero: the sample roll calls and
 * safety questions, read on the phone (`only_on_device`, always) against a
 * made-up roster, with failures counted by kind.
 */

type Kind = "rollCall" | "safety";
type Lang = "all" | "es" | "en";
const REPEATS = [1, 3, 5] as const;

type Run =
  | { kind: "rollCall"; sample: number; check: RollCallCheck; source: string; ms: number }
  | { kind: "safety"; sample: number; failures: SafetyFailure[]; source: string; ms: number }
  | { kind: Kind; sample: number; error: AiErrorCode };

const ROLL_FAILURE_TEXT: Record<RollCallFailure, string> = {
  missed: "aiDiagnostics.trail.failure.missed",
  invented: "aiDiagnostics.trail.failure.invented",
  wrong: "aiDiagnostics.trail.failure.wrong",
};

const SAFETY_FAILURE_TEXT: Record<SafetyFailure, string> = {
  field: "aiDiagnostics.trail.safetyFailure.field",
  person: "aiDiagnostics.trail.safetyFailure.person",
  blood_type: "aiDiagnostics.trail.safetyFailure.blood_type",
};

const errorCode = (e: unknown): AiErrorCode => (e instanceof AiError ? e.code : "unknown");

export function TrailSamplesRunner({ errorText }: { errorText: Record<AiErrorCode, string> }) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  const [kind, setKind] = useState<Kind>("rollCall");
  const [lang, setLang] = useState<Lang>("all");
  const [repeats, setRepeats] = useState<(typeof REPEATS)[number]>(1);
  const [runs, setRuns] = useState<Run[]>([]);
  const [running, setRunning] = useState(false);
  const [planned, setPlanned] = useState(0);

  const samples = (kind === "rollCall" ? ROLL_CALL_SAMPLES : SAFETY_SAMPLES)
    .map((sample, index) => ({ lang: sample.lang, index }))
    .filter((sample) => lang === "all" || sample.lang === lang);

  const run = async () => {
    setRunning(true);
    setRuns([]);
    setPlanned(samples.length * repeats);
    for (let round = 0; round < repeats; round++) {
      for (const { index } of samples) {
        let result: Run;
        try {
          if (kind === "rollCall") {
            const sample = ROLL_CALL_SAMPLES[index];
            const { reading, source, ms } = await readRollCall(sample.phrase, SAMPLE_ROSTER);
            result = { kind, sample: index, check: checkRollCall(sample, reading), source, ms };
          } else {
            const sample = SAFETY_SAMPLES[index];
            const { query, source, ms } = await readSafetyQuery(sample.question, SAMPLE_ROSTER);
            result = { kind, sample: index, failures: checkSafety(sample, query), source, ms };
          }
        } catch (e) {
          result = { kind, sample: index, error: errorCode(e) };
        }
        setRuns((previous) => [...previous, result]);
      }
    }
    setRunning(false);
  };

  const answered = runs.filter((r): r is Exclude<Run, { error: AiErrorCode }> => !("error" in r));
  const isPerfect = (r: Run) =>
    !("error" in r) && (r.kind === "rollCall" ? !r.check.failures.length && !r.check.unplaced.length : !r.failures.length);
  const perfect = runs.filter(isPerfect).length;
  const errors = runs.length - answered.length;
  const onDevice = answered.filter((r) => r.source === "on_device").length;
  const averageMs = answered.length ? Math.round(answered.reduce((sum, r) => sum + r.ms, 0) / answered.length) : 0;

  const rollTally: Record<RollCallFailure | "unplaced", number> = { missed: 0, invented: 0, wrong: 0, unplaced: 0 };
  const safetyTally: Record<SafetyFailure, number> = { field: 0, person: 0, blood_type: 0 };
  for (const r of answered) {
    if (r.kind === "rollCall") {
      for (const f of r.check.failures) rollTally[f.failure]++;
      rollTally.unplaced += r.check.unplaced.length;
    } else {
      for (const f of r.failures) safetyTally[f]++;
    }
  }

  const choose = (next: Kind) => {
    setKind(next);
    setRuns([]);
  };

  return (
    <>
      <SectionHeader title={t("aiDiagnostics.trail.title")} />
      <Text style={styles.hint}>
        {t("aiDiagnostics.trail.hint", { rollCalls: ROLL_CALL_SAMPLES.length, questions: SAFETY_SAMPLES.length })}
      </Text>
      <View style={styles.chipRow}>
        <Chip label={t("aiDiagnostics.trail.rollCalls")} selected={kind === "rollCall"} onPress={() => choose("rollCall")} disabled={running} />
        <Chip label={t("aiDiagnostics.trail.questions")} selected={kind === "safety"} onPress={() => choose("safety")} disabled={running} />
      </View>
      <View style={styles.chipRow}>
        {(["all", "es", "en"] as const).map((l) => (
          <Chip
            key={l}
            label={t(l === "all" ? "aiDiagnostics.samples.langAll" : l === "es" ? "aiDiagnostics.samples.langEs" : "aiDiagnostics.samples.langEn")}
            selected={lang === l}
            onPress={() => setLang(l)}
            disabled={running}
          />
        ))}
      </View>
      <View style={styles.chipRow}>
        {REPEATS.map((n) => (
          <Chip key={n} label={t("aiDiagnostics.samples.repeats", { count: n })} selected={repeats === n} onPress={() => setRepeats(n)} disabled={running} />
        ))}
      </View>
      <Button
        title={t("aiDiagnostics.trail.run", { count: samples.length * repeats })}
        variant="secondary"
        onPress={() => void run()}
        loading={running}
        style={styles.gap}
      />
      {running ? <Text style={styles.hint}>{t("aiDiagnostics.samples.progress", { done: runs.length, total: planned })}</Text> : null}

      {runs.length > 0 ? (
        <Card variant="filled" style={styles.card}>
          <Text style={styles.title}>{t("aiDiagnostics.samples.summary", { passed: perfect, total: runs.length })}</Text>
          <Text style={styles.hint}>{t("aiDiagnostics.samples.sources", { device: onDevice, cloud: answered.length - onDevice, ms: averageMs })}</Text>
          {errors > 0 ? <Text style={styles.bad}>{t("aiDiagnostics.samples.errors", { count: errors })}</Text> : null}
          {kind === "rollCall"
            ? (["missed", "invented", "wrong"] as const).map((f) => (
                <Text key={f} style={rollTally[f] ? styles.bad : styles.line}>
                  {t("aiDiagnostics.trail.tally", { failure: t(ROLL_FAILURE_TEXT[f]), count: rollTally[f] })}
                </Text>
              ))
            : (["field", "person", "blood_type"] as const).map((f) => (
                <Text key={f} style={safetyTally[f] ? styles.bad : styles.line}>
                  {t("aiDiagnostics.trail.tally", { failure: t(SAFETY_FAILURE_TEXT[f]), count: safetyTally[f] })}
                </Text>
              ))}
          {kind === "rollCall" ? (
            <Text style={rollTally.unplaced ? styles.bad : styles.line}>{t("aiDiagnostics.trail.unplaced", { count: rollTally.unplaced })}</Text>
          ) : null}
        </Card>
      ) : null}

      {runs
        .filter((r) => !isPerfect(r))
        .map((r, index) => (
          <Card key={index} variant="filled" style={styles.card}>
            <Text style={styles.line}>{r.kind === "rollCall" ? ROLL_CALL_SAMPLES[r.sample].phrase : SAFETY_SAMPLES[r.sample].question}</Text>
            {"error" in r ? (
              <Text style={styles.bad}>{t(errorText[r.error])}</Text>
            ) : r.kind === "rollCall" ? (
              <>
                {r.check.failures.map((f) => (
                  <Text key={f.name} style={styles.bad}>
                    {t("aiDiagnostics.trail.personFailed", { name: f.name, failure: t(ROLL_FAILURE_TEXT[f.failure]) })}
                  </Text>
                ))}
                {r.check.unplaced.map((name) => (
                  <Text key={name} style={styles.bad}>
                    {t("aiDiagnostics.trail.notPlaced", { name })}
                  </Text>
                ))}
              </>
            ) : (
              r.failures.map((f) => (
                <Text key={f} style={styles.bad}>
                  {t(SAFETY_FAILURE_TEXT[f])}
                </Text>
              ))
            )}
          </Card>
        ))}
    </>
  );
}

function Chip({ label, selected, onPress, disabled }: { label: string; selected: boolean; onPress: () => void; disabled?: boolean }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    hint: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: spacing.sm },
    gap: { marginTop: spacing.lg },
    card: { marginTop: spacing.md },
    title: { ...textStyles.labelMedium, color: c.textPrimary },
    line: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: spacing.xs },
    bad: { ...textStyles.labelSmall, color: c.dangerText, marginTop: spacing.xs },
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md },
    chip: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.lg, borderRadius: radii.pill, backgroundColor: c.surfaceMuted },
    chipSelected: { backgroundColor: c.inverseSurface },
    chipText: { ...textStyles.labelSmall, color: c.textPrimary },
    chipTextSelected: { color: c.onInverseSurface },
  });
