import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Icon, Input, ListItem, Notice, SectionHeader, Skeleton } from "../components/ui";
import { ToggleRow } from "../components/ToggleRow";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { radii } from "../constants/radii";
import { useTheme } from "../hooks/useTheme";
import { useThemedStyles } from "../hooks/useThemedStyles";
import {
  AiError,
  generate,
  getAiConfig,
  getAppCheckDebugToken,
  getAvailability,
  INFERENCE_MODES,
  prepare,
  type AiErrorCode,
  type Availability,
  type DownloadProgress,
  type GenerateResult,
  type InferenceMode,
} from "../lib/ai";
import { buildEventDraftSystem, draftEventFromPhrase, eventDraftSchema } from "../lib/ai/eventDraft";
import {
  checkSample,
  EVENT_DRAFT_SAMPLES,
  SAMPLE_FIELDS,
  tallyReadings,
  type SampleCheck,
  type SampleFailure,
  type SampleField,
} from "../lib/ai/eventDraftSamples";
import { TrailSamplesRunner } from "../components/trail/TrailSamplesRunner";
import type { ThemeTokens } from "../theme";

/**
 * FARA-72 — AI diagnostics (development builds and the judges' APK only).
 * Shows whether this phone has the local model, downloads it, and runs one
 * sentence in a chosen mode, saying who answered and how long it took.
 * Nothing typed here is stored or logged.
 */

type SampleRun = { sample: number; checks: SampleCheck[]; source: string; ms: number } | { sample: number; error: AiErrorCode };
type SampleLang = "all" | "es" | "en";
const SAMPLE_LANGS: SampleLang[] = ["all", "es", "en"];
const SAMPLE_REPEATS = [1, 3, 5] as const;
/** Waits before retrying a reading the cloud turned away for its rate limit. */
const BUSY_RETRY_MS = [5000, 15000, 30000];

const SAMPLE_LANG_TEXT: Record<SampleLang, string> = {
  all: "aiDiagnostics.samples.langAll",
  es: "aiDiagnostics.samples.langEs",
  en: "aiDiagnostics.samples.langEn",
};

const FAILURE_TEXT: Record<SampleFailure, string> = {
  missed: "aiDiagnostics.samples.failure.missed",
  invented: "aiDiagnostics.samples.failure.invented",
  wrong: "aiDiagnostics.samples.failure.wrong",
};

const SAMPLE_FIELD_TEXT: Record<SampleField, string> = {
  title: "aiDiagnostics.samples.fields.title",
  difficulty: "aiDiagnostics.samples.fields.difficulty",
  day: "aiDiagnostics.samples.fields.day",
  startTime: "aiDiagnostics.samples.fields.startTime",
  endTime: "aiDiagnostics.samples.fields.endTime",
  meetingPoint: "aiDiagnostics.samples.fields.meetingPoint",
  capacity: "aiDiagnostics.samples.fields.capacity",
  equipment: "aiDiagnostics.samples.fields.equipment",
};

const AVAILABILITY_TEXT: Record<Availability, string> = {
  available: "aiDiagnostics.model.available",
  downloadable: "aiDiagnostics.model.downloadable",
  downloading: "aiDiagnostics.model.downloading",
  unavailable: "aiDiagnostics.model.unavailable",
};

const MODE_TEXT: Record<InferenceMode, { title: string; hint: string }> = {
  only_on_device: { title: "aiDiagnostics.mode.only_on_device", hint: "aiDiagnostics.mode.only_on_deviceHint" },
  prefer_on_device: { title: "aiDiagnostics.mode.prefer_on_device", hint: "aiDiagnostics.mode.prefer_on_deviceHint" },
  prefer_in_cloud: { title: "aiDiagnostics.mode.prefer_in_cloud", hint: "aiDiagnostics.mode.prefer_in_cloudHint" },
  only_in_cloud: { title: "aiDiagnostics.mode.only_in_cloud", hint: "aiDiagnostics.mode.only_in_cloudHint" },
};

const ERROR_TEXT: Record<AiErrorCode, string> = {
  not_supported: "aiDiagnostics.errors.not_supported",
  on_device_unavailable: "aiDiagnostics.errors.on_device_unavailable",
  network: "aiDiagnostics.errors.network",
  app_check: "aiDiagnostics.errors.app_check",
  service_disabled: "aiDiagnostics.errors.service_disabled",
  busy: "aiDiagnostics.errors.busy",
  invalid_format: "aiDiagnostics.errors.invalid_format",
  invalid_request: "aiDiagnostics.errors.invalid_request",
  unknown: "aiDiagnostics.errors.unknown",
};

const errorCode = (e: unknown): AiErrorCode => (e instanceof AiError ? e.code : "unknown");

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
  return `${Math.round(bytes / 1024 / 1024)} MB`;
}

export default function AiDiagnostics() {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);

  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<InferenceMode>("prefer_on_device");
  const [asJson, setAsJson] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<GenerateResult<unknown> | null>(null);
  const [error, setError] = useState<AiErrorCode | null>(null);
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [samples, setSamples] = useState<SampleRun[]>([]);
  const [samplesRunning, setSamplesRunning] = useState(false);
  const [sampleLang, setSampleLang] = useState<SampleLang>("all");
  const [repeats, setRepeats] = useState<(typeof SAMPLE_REPEATS)[number]>(1);
  const [plannedReadings, setPlannedReadings] = useState(0);
  const config = getAiConfig();

  const { data: availability, refetch } = useQuery<Availability>({
    queryKey: ["ai", "availability"],
    queryFn: getAvailability,
  });

  const download = async () => {
    setDownloading(true);
    setError(null);
    try {
      await prepare(setProgress);
    } catch (e) {
      setError(errorCode(e));
    } finally {
      setDownloading(false);
      setProgress(null);
      void refetch();
    }
  };

  const run = async () => {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      setResult(
        asJson
          ? await generate({ prompt, mode, system: buildEventDraftSystem(new Date()), schema: eventDraftSchema })
          : await generate({ prompt, mode }),
      );
    } catch (e) {
      setError(errorCode(e));
    } finally {
      setRunning(false);
    }
  };

  const chosenSamples = EVENT_DRAFT_SAMPLES.map((sample, index) => ({ sample, index })).filter(
    ({ sample }) => sampleLang === "all" || sample.lang === sampleLang,
  );

  /**
   * FARA-75 — the sample sentences, each read `repeats` times (the phone
   * model does not answer the same way twice), graded field by field.
   */
  const runSamples = async () => {
    setSamplesRunning(true);
    setSamples([]);
    setPlannedReadings(chosenSamples.length * repeats);
    const now = new Date();
    for (let round = 0; round < repeats; round++) {
      for (const { sample, index } of chosenSamples) {
        let run: SampleRun = { sample: index, error: "unknown" };
        // The cloud's free tier limits requests per minute: wait and retry, so
        // the report measures the reading and not the quota.
        for (const wait of [0, ...BUSY_RETRY_MS]) {
          if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
          try {
            const { draft, source, ms } = await draftEventFromPhrase(sample.phrase, { now, mode });
            run = { sample: index, checks: checkSample(sample, draft, now), source, ms };
          } catch (e) {
            run = { sample: index, error: errorCode(e) };
          }
          if (!("error" in run) || run.error !== "busy") break;
        }
        setSamples((previous) => [...previous, run]);
      }
    }
    setSamplesRunning(false);
  };

  const report = tallyReadings(samples.map((run) => ("checks" in run ? run.checks : null)));
  const answered = samples.filter((run): run is Extract<SampleRun, { checks: SampleCheck[] }> => "checks" in run);
  const onDeviceCount = answered.filter((run) => run.source === "on_device").length;
  const averageMs = answered.length ? Math.round(answered.reduce((sum, run) => sum + run.ms, 0) / answered.length) : 0;
  const failedRuns = samples.filter((run) => !("checks" in run) || run.checks.some((check) => !check.ok));

  const loadToken = async () => setToken(await getAppCheckDebugToken());

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.intro}>{t("aiDiagnostics.intro")}</Text>

        <SectionHeader title={t("aiDiagnostics.model.title")} />
        {availability === undefined ? (
          <Skeleton height={56} />
        ) : (
          <Notice
            kind={availability === "available" ? "positive" : availability === "unavailable" ? "warning" : "info"}
            message={t(AVAILABILITY_TEXT[availability])}
          />
        )}
        {progress && progress.bytesTotal === 0 && progress.fraction !== undefined ? (
          <Text style={styles.hint}>{t("aiDiagnostics.model.progressPercent", { percent: Math.round(progress.fraction * 100) })}</Text>
        ) : null}
        {progress && progress.bytesTotal > 0 ? (
          <Text style={styles.hint}>
            {t("aiDiagnostics.model.progress", {
              done: formatBytes(progress.bytesDownloaded),
              total: formatBytes(progress.bytesTotal),
            })}
          </Text>
        ) : null}
        {availability === "downloadable" || availability === "downloading" ? (
          <Button
            title={t("aiDiagnostics.model.download")}
            variant="secondary"
            onPress={() => void download()}
            loading={downloading}
            style={styles.gap}
          />
        ) : null}

        <SectionHeader title={t("aiDiagnostics.mode.title")} />
        {INFERENCE_MODES.map((key, index) => (
          <ListItem
            key={key}
            title={t(MODE_TEXT[key].title)}
            description={t(MODE_TEXT[key].hint)}
            onPress={() => setMode(key)}
            trailing={<Icon name={mode === key ? "radio-button-on" : "radio-button-off"} size={22} color={mode === key ? c.brand : c.textMuted} />}
            divider={index < INFERENCE_MODES.length - 1}
          />
        ))}

        <Input
          label={t("aiDiagnostics.prompt.label")}
          placeholder={t("aiDiagnostics.prompt.placeholder")}
          value={prompt}
          onChangeText={setPrompt}
          multiline
          style={styles.prompt}
        />
        <ToggleRow label={t("aiDiagnostics.json")} hint={t("aiDiagnostics.jsonHint")} value={asJson} onChange={setAsJson} />

        <Button title={t("aiDiagnostics.run")} onPress={() => void run()} loading={running} disabled={!prompt.trim()} style={styles.gap} />

        {error ? <Notice kind="negative" message={t(ERROR_TEXT[error])} style={styles.gap} /> : null}

        {result ? (
          <>
            <SectionHeader title={t("aiDiagnostics.result.title")} />
            <Card variant="filled">
              <Text style={styles.source}>
                {t(result.source === "on_device" ? "aiDiagnostics.result.sourceOnDevice" : "aiDiagnostics.result.sourceCloud", {
                  ms: result.ms,
                })}
              </Text>
              <Text style={styles.answer} selectable>
                {result.json ? JSON.stringify(result.json, null, 2) : result.text}
              </Text>
            </Card>
          </>
        ) : null}

        <SectionHeader title={t("aiDiagnostics.samples.title")} />
        <Text style={styles.hint}>{t("aiDiagnostics.samples.hint", { count: EVENT_DRAFT_SAMPLES.length })}</Text>
        <View style={styles.chipRow}>
          {SAMPLE_LANGS.map((lang) => (
            <Chip key={lang} label={t(SAMPLE_LANG_TEXT[lang])} selected={sampleLang === lang} onPress={() => setSampleLang(lang)} disabled={samplesRunning} />
          ))}
        </View>
        <View style={styles.chipRow}>
          {SAMPLE_REPEATS.map((n) => (
            <Chip key={n} label={t("aiDiagnostics.samples.repeats", { count: n })} selected={repeats === n} onPress={() => setRepeats(n)} disabled={samplesRunning} />
          ))}
        </View>
        <Button
          title={t("aiDiagnostics.samples.run", { count: chosenSamples.length * repeats })}
          variant="secondary"
          onPress={() => void runSamples()}
          loading={samplesRunning}
          style={styles.gap}
        />
        {samplesRunning ? (
          <Text style={styles.hint}>{t("aiDiagnostics.samples.progress", { done: samples.length, total: plannedReadings })}</Text>
        ) : null}
        {samples.length > 0 ? (
          <Card variant="filled" style={styles.sample}>
            <Text style={styles.source}>
              {t("aiDiagnostics.samples.summary", { passed: report.perfect, total: report.readings })}
            </Text>
            <Text style={styles.hint}>
              {t("aiDiagnostics.samples.sources", { device: onDeviceCount, cloud: answered.length - onDeviceCount, ms: averageMs })}
            </Text>
            {report.errors > 0 ? <Text style={styles.failed}>{t("aiDiagnostics.samples.errors", { count: report.errors })}</Text> : null}
            {SAMPLE_FIELDS.map((field) => {
              const tally = report.fields[field];
              const total = tally.ok + tally.missed + tally.invented + tally.wrong;
              return (
                <Text key={field} style={tally.ok === total ? styles.fieldOk : styles.fieldBad}>
                  {t("aiDiagnostics.samples.fieldTally", {
                    field: t(SAMPLE_FIELD_TEXT[field]),
                    ok: tally.ok,
                    total,
                    missed: tally.missed,
                    invented: tally.invented,
                    wrong: tally.wrong,
                  })}
                </Text>
              );
            })}
          </Card>
        ) : null}
        {failedRuns.map((run, index) => (
          <Card key={index} variant="filled" style={styles.sample}>
            <Text style={styles.answer}>{EVENT_DRAFT_SAMPLES[run.sample].phrase}</Text>
            {"error" in run ? (
              <Text style={styles.failed}>{t(ERROR_TEXT[run.error])}</Text>
            ) : (
              <>
                <Text style={styles.hint}>
                  {t(run.source === "on_device" ? "aiDiagnostics.result.sourceOnDevice" : "aiDiagnostics.result.sourceCloud", { ms: run.ms })}
                </Text>
                {run.checks.filter((check) => !check.ok).map((check) => (
                  <Text key={check.field} style={styles.failed}>
                    {t("aiDiagnostics.samples.fieldFailed", {
                      field: t(SAMPLE_FIELD_TEXT[check.field]),
                      failure: t(FAILURE_TEXT[check.failure!]),
                    })}
                  </Text>
                ))}
              </>
            )}
          </Card>
        ))}

        <TrailSamplesRunner errorText={ERROR_TEXT} />

        {config.appCheckProvider !== "none" ? (
          <>
            <SectionHeader title={t("aiDiagnostics.appCheck.title")} />
            <Text style={styles.hint}>{t("aiDiagnostics.appCheck.provider", { provider: config.appCheckProvider })}</Text>
            {config.appCheckProvider === "debug" ? (
              <>
                {token ? (
                  <>
                    <Text style={styles.token} selectable>
                      {token}
                    </Text>
                    <Text style={styles.hint}>{t("aiDiagnostics.appCheck.tokenHint")}</Text>
                  </>
                ) : token === null ? (
                  <Text style={styles.hint}>{t("aiDiagnostics.appCheck.noToken")}</Text>
                ) : null}
                <Button
                  title={t("aiDiagnostics.appCheck.load")}
                  variant="ghost"
                  size="small"
                  onPress={() => void loadToken()}
                  style={styles.gap}
                />
              </>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/** A small toggle for the sample options. */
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
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    content: {
      paddingHorizontal: spacing.screen,
      paddingBottom: spacing["3xl"],
    },
    intro: {
      ...textStyles.paragraphMedium,
      color: c.textSecondary,
      marginTop: spacing.lg,
    },
    hint: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
      marginTop: spacing.sm,
    },
    gap: {
      marginTop: spacing.lg,
    },
    prompt: {
      minHeight: 88,
      textAlignVertical: "top",
    },
    source: {
      ...textStyles.labelMedium,
      color: c.textPrimary,
    },
    answer: {
      ...textStyles.paragraphSmall,
      color: c.textPrimary,
      marginTop: spacing.sm,
    },
    sample: {
      marginTop: spacing.md,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    chip: {
      minHeight: 44,
      justifyContent: "center",
      paddingHorizontal: spacing.lg,
      borderRadius: radii.pill,
      backgroundColor: c.surfaceMuted,
    },
    chipSelected: {
      backgroundColor: c.inverseSurface,
    },
    chipText: {
      ...textStyles.labelSmall,
      color: c.textPrimary,
    },
    chipTextSelected: {
      color: c.onInverseSurface,
    },
    fieldOk: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
      marginTop: spacing.xs,
    },
    fieldBad: {
      ...textStyles.labelSmall,
      color: c.dangerText,
      marginTop: spacing.xs,
    },
    passed: {
      ...textStyles.labelSmall,
      color: c.successText,
      marginTop: spacing.xs,
    },
    failed: {
      ...textStyles.labelSmall,
      color: c.dangerText,
      marginTop: spacing.xs,
    },
    token: {
      ...textStyles.labelSmall,
      color: c.textPrimary,
      marginTop: spacing.sm,
    },
  });
