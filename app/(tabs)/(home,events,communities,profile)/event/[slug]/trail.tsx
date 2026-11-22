import { useEffect, useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { Button, ConfirmSheet, EmptyState, Input, Notice, ScreenHeader, SectionHeader, Sheet, SkeletonRows, useToast } from "../../../../../components/ui";
import { LoadErrorState } from "../../../../../components/LoadErrorState";
import { AttendanceText, RollCallBox, SafetyBox, SAFETY_FIELD_LABEL, TrailPersonRow, trailName } from "../../../../../components/trail";
import { makeFactStyles } from "../../../../../components/event";
import { useEvent } from "../../../../../hooks/useEvent";
import { useAiAvailability, useTrailMode } from "../../../../../hooks/useTrail";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import { prepare, release, warmUp, type DownloadProgress } from "../../../../../lib/ai";
import { searchRoster } from "../../../../../lib/trail/names";
import { callUrl, internationalNumber, smsUrl, whatsAppUrl } from "../../../../../utils/phone";
import { textStyles } from "../../../../../constants/typography";
import { spacing } from "../../../../../constants/spacing";
import type { TrailAttendee } from "../../../../../types";
import type { ThemeTokens } from "../../../../../theme";

/**
 * FARA-73 — Modo Sendero. The organizer downloads the list with signal;
 * on the trail, without signal, takes the roll call (by sentence when the
 * phone has the local model, by hand always) and asks safety questions. The
 * attendees' data never leaves the phone: the AI runs `only_on_device`, and
 * without a local model the AI controls are simply not there.
 */
/** "domingo, 22 de noviembre, 1:41 a. m.": reads inside a sentence, no capital. */
function moment(iso: string, language: string): string {
  return new Date(iso).toLocaleString(language === "en" ? "en-US" : "es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function TrailModeScreen() {
  const { t, i18n } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  const fact = useThemedStyles(makeFactStyles);
  const toast = useToast();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const eventQuery = useEvent(slug);
  const event = eventQuery.data;
  const trail = useTrailMode(slug);
  const availability = useAiAvailability();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<TrailAttendee | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [modelProgress, setModelProgress] = useState<DownloadProgress | null>(null);
  const [preparing, setPreparing] = useState(false);

  const pack = trail.pack;
  // Offline, the event may not load: the pack alone is enough to work.
  const canUse = !!pack || !!event?.viewer?.can_see_attendee_details;
  const aiReady = availability.data === "available";
  // Sorted here with the language's rules, so "Óscar" sits with the O's.
  const attendees = [...(pack?.attendees ?? [])].sort((a, b) => trailName(a).localeCompare(trailName(b), i18n.language));
  const roster = attendees.map((a) => ({ ...a, id: a.attendee_id, firstName: a.first_name, lastName: a.last_name }));
  const shown = searchRoster(roster, search);
  const current = Object.fromEntries(attendees.map((a) => [a.attendee_id, trail.attended(a.attendee_id)]));
  const here = attendees.filter((a) => current[a.attendee_id] === true).length;
  const missing = attendees.filter((a) => current[a.attendee_id] === false).length;
  const contactError = () => toast.show(t("trail.contactError"));

  // Keep the phone model loaded while this screen is open, so the roll call answers at once.
  useEffect(() => {
    if (!aiReady || !pack) return;
    void warmUp();
    return release;
  }, [aiReady, pack]);

  const downloadPack = () =>
    trail.download.mutate(undefined, {
      onSuccess: (count) => toast.show(t("trail.prep.downloaded", { count })),
      onError: () => toast.show(t("trail.prep.downloadError")),
    });

  const downloadModel = async () => {
    setPreparing(true);
    try {
      await prepare(setModelProgress);
    } catch {
      toast.show(t("trail.prep.modelError"));
    } finally {
      setPreparing(false);
      setModelProgress(null);
      void availability.refetch();
    }
  };

  const save = async (changes: Record<number, boolean | null>) => {
    await trail.mark(changes);
    toast.show(t("trail.rollCall.saved"));
  };

  if (!pack && eventQuery.isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <ScreenHeader back title={t("trail.title")} size="compact" />
        <SkeletonRows style={styles.content} />
      </SafeAreaView>
    );
  }

  const number = selected ? internationalNumber(selected.phone_number, selected.country_code) : "";
  const contactNumber = selected?.emergency_contact?.phone ? internationalNumber(selected.emergency_contact.phone, selected.country_code) : "";
  const open = (url: string) => void Linking.openURL(url).catch(contactError);
  const progressText = modelProgress
    ? modelProgress.fraction !== undefined
      ? t("trail.prep.modelProgress", { percent: Math.round(modelProgress.fraction * 100) })
      : null
    : null;

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <ScreenHeader back title={t("trail.title")} subtitle={pack?.event.title ?? event?.title} size="compact" />
      {trail.pack === undefined ? (
        <SkeletonRows style={styles.content} />
      ) : !canUse && eventQuery.isError ? (
        <LoadErrorState onRetry={() => void eventQuery.refetch()} />
      ) : !canUse ? (
        <EmptyState style={styles.content} title={t("trail.noPermission")} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.intro}>{t("trail.intro")}</Text>

          <SectionHeader title={t("trail.prep.title")} />
          <View>
            <View style={fact.row}>
              <Text style={fact.title}>{pack ? t("trail.prep.packReady", { count: attendees.length }) : t("trail.prep.packMissing")}</Text>
              <Text style={fact.detail}>
                {pack
                  ? t("trail.prep.packDetail", {
                      saved: moment(pack.generated_at, i18n.language),
                      deleted: moment(pack.delete_after, i18n.language),
                    })
                  : t("trail.prep.packHint")}
              </Text>
              <Button
                title={pack ? t("trail.prep.update") : t("trail.prep.download")}
                variant={pack ? "secondary" : "primary"}
                onPress={downloadPack}
                loading={trail.download.isPending}
              />
            </View>
            <View style={fact.row}>
              {availability.data === undefined ? (
                <Text style={fact.detail}>{t("trail.prep.modelChecking")}</Text>
              ) : aiReady ? (
                <>
                  <Text style={fact.title}>{t("trail.prep.modelReady")}</Text>
                  <Text style={fact.detail}>{t("trail.prep.modelReadyHint")}</Text>
                </>
              ) : availability.data === "unavailable" ? (
                <Notice kind="info" title={t("trail.prep.standardTitle")} message={t("trail.prep.standardHint")} />
              ) : (
                <>
                  <Text style={fact.title}>{t("trail.prep.modelMissing")}</Text>
                  <Text style={fact.detail}>{progressText ?? t("trail.prep.modelMissingHint")}</Text>
                  <Button title={t("trail.prep.modelDownload")} variant="secondary" onPress={() => void downloadModel()} loading={preparing} />
                </>
              )}
            </View>
          </View>

          {pack ? (
            <>
              {aiReady ? (
                <>
                  <SectionHeader title={t("trail.rollCall.title")} />
                  <RollCallBox attendees={attendees} current={current} onSave={save} />
                  <SectionHeader title={t("trail.safety.title")} />
                  <SafetyBox attendees={attendees} onContactError={contactError} />
                </>
              ) : null}

              <SectionHeader title={t("trail.list.title")} />
              <Text style={styles.summary}>
                {t("trail.list.summary", { here, total: attendees.length })} {missing ? t("trail.list.missing", { count: missing }) : ""}
              </Text>
              <Text style={trail.sync === "rejected" ? styles.syncBad : styles.sync}>
                {t(trail.sync === "synced" ? "trail.sync.synced" : trail.sync === "pending" ? "trail.sync.pending" : "trail.sync.rejected")}
              </Text>
              <Input
                placeholder={t("trail.list.search")}
                accessibilityLabel={t("trail.list.search")}
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
                returnKeyType="search"
              />
              <View>
                {shown.map((a) => (
                  <TrailPersonRow
                    key={a.attendee_id}
                    attendee={a}
                    attended={current[a.attendee_id]}
                    onOpen={() => setSelected(a)}
                    onToggleHere={() => void trail.mark({ [a.attendee_id]: current[a.attendee_id] === true ? null : true })}
                    onContactError={contactError}
                  />
                ))}
                {!shown.length ? <Text style={styles.hint}>{t("trail.list.noResults")}</Text> : null}
              </View>
              {attendees.some((a) => current[a.attendee_id] == null) ? (
                <Button
                  title={t("trail.list.markAll")}
                  variant="ghost"
                  onPress={() =>
                    void trail.mark(Object.fromEntries(attendees.filter((a) => current[a.attendee_id] == null).map((a) => [a.attendee_id, true])))
                  }
                />
              ) : null}

              <Button title={t("trail.delete.action")} variant="ghost" icon="trash-outline" onPress={() => setConfirmDelete(true)} style={styles.delete} />
            </>
          ) : null}
        </ScrollView>
      )}

      <Sheet visible={!!selected} onClose={() => setSelected(null)} title={selected ? trailName(selected) : ""}>
        {selected ? (
          <View style={styles.sheet}>
            <AttendanceText attended={trail.attended(selected.attendee_id)} />
            <View style={styles.sheetRow}>
              <Button
                title={t("trail.person.here")}
                variant={trail.attended(selected.attendee_id) === true ? "inverse" : "secondary"}
                onPress={() => void trail.mark({ [selected.attendee_id]: true })}
                style={styles.flex}
              />
              <Button
                title={t("trail.person.missing")}
                variant={trail.attended(selected.attendee_id) === false ? "inverse" : "secondary"}
                onPress={() => void trail.mark({ [selected.attendee_id]: false })}
                style={styles.flex}
              />
            </View>
            {(
              [
                ["blood_type", selected.blood_type],
                ["allergies", selected.allergies.length ? selected.allergies.join(", ") : null],
                ["health_coverage", selected.health_coverage],
              ] as const
            ).map(([field, value]) => (
              <View key={field} style={fact.row}>
                <Text style={fact.title}>{value ?? t("trail.safety.notShared")}</Text>
                <Text style={fact.detail}>{t(SAFETY_FIELD_LABEL[field])}</Text>
              </View>
            ))}
            <View style={fact.row}>
              <Text style={fact.title}>
                {selected.emergency_contact
                  ? [selected.emergency_contact.name, selected.emergency_contact.relationship ? `(${selected.emergency_contact.relationship})` : null]
                      .filter(Boolean)
                      .join(" ")
                  : t("trail.safety.notShared")}
              </Text>
              <Text style={fact.detail}>{t(SAFETY_FIELD_LABEL.emergency_contact)}</Text>
              {contactNumber ? (
                <Button title={t("trail.person.callContact", { name: selected.emergency_contact?.name?.split(" ")[0] ?? "" })} variant="secondary" icon="call-outline" onPress={() => open(callUrl(contactNumber))} />
              ) : null}
            </View>
            {number ? (
              <View style={styles.sheetActions}>
                <Button title={t("trail.person.call")} variant="secondary" icon="call-outline" onPress={() => open(callUrl(number))} />
                <Button title={t("trail.person.sms")} variant="secondary" icon="chatbubble-outline" onPress={() => open(smsUrl(number))} />
                <Button title={t("trail.person.whatsapp")} variant="secondary" icon="chatbubble-outline" onPress={() => open(whatsAppUrl(number))} />
              </View>
            ) : (
              <Text style={styles.hint}>{t("trail.person.noPhone")}</Text>
            )}
          </View>
        ) : null}
      </Sheet>

      <ConfirmSheet
        visible={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t("trail.delete.title")}
        message={t(trail.sync === "synced" ? "trail.delete.message" : "trail.delete.messagePending")}
        confirmLabel={t("trail.delete.confirm")}
        confirmVariant="danger"
        onConfirm={() => {
          setConfirmDelete(false);
          void trail.remove().then(() => toast.show(t("trail.delete.done")));
        }}
      />
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: spacing.screen, paddingBottom: spacing["3xl"], gap: spacing.md },
    intro: { ...textStyles.paragraphMedium, color: c.textSecondary, marginTop: spacing.sm },
    summary: { ...textStyles.paragraphMedium, color: c.textPrimary },
    sync: { ...textStyles.paragraphSmall, color: c.textSecondary },
    syncBad: { ...textStyles.labelSmall, color: c.dangerText },
    hint: { ...textStyles.paragraphSmall, color: c.textSecondary, paddingVertical: spacing.md },
    delete: { marginTop: spacing.lg },
    sheet: { gap: spacing.md, paddingBottom: spacing.lg },
    sheetRow: { flexDirection: "row", gap: spacing.sm },
    sheetActions: { gap: spacing.sm },
    flex: { flex: 1 },
  });
