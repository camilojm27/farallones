import { DateBlock, TicketBar } from "../../../../../components/brand";
import { LoadErrorState } from "../../../../../components/LoadErrorState";
import { formatWeekdayClock } from "../../../../../utils/eventPresentation";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { DISPLAY_MAX_FONT_SCALE, textStyles } from "../../../../../constants/typography";
import { spacing } from "../../../../../constants/spacing";
import { Button, Notice, ScreenHeader, SkeletonRows } from "../../../../../components/ui";
import { DynamicProfileField } from "../../../../../components/DynamicProfileField";
import { useEvent, useEventRegistrationForm, useRegisterForEvent } from "../../../../../hooks/useEvent";
import { useState } from "react";
import { buildExtraData, type DynamicValue } from "../../../../../utils/joinForm";
import { fieldLabel } from "../../../../../utils/labels";
import type { RegisterForEventPayload, RegistrationRequirement } from "../../../../../types";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../../../../theme";

// Stable per-field key for local form state. Globals use their field_key;
// custom fields fall back to their id (they don't carry a field_key).
function fieldId(field: RegistrationRequirement): string {
  return field.field_key ?? `custom:${field.custom_field_id}`;
}

export default function RegisterScreen() {
  const styles = useThemedStyles(makeStyles);
  const { t, i18n } = useTranslation();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const eventQuery = useEvent(slug);
  const event = eventQuery.data;
  const formQuery = useEventRegistrationForm(slug);
  const registerMutation = useRegisterForEvent(slug!);

  const [formValues, setFormValues] = useState<Record<string, DynamicValue>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");

  const form = formQuery.data;
  const loading = formQuery.isLoading || eventQuery.isLoading;
  const error = formQuery.error || eventQuery.error;
  const requirements = form?.requirements ?? [];
  const pendingFields = requirements.filter((r) => !r.already_satisfied);
  const satisfiedCount = requirements.filter((r) => r.already_satisfied).length;
  const totalCount = requirements.length;

  const isPresent = (value: unknown): boolean => {
    if (value === undefined || value === null) return false;
    if (typeof value === "string") return value.trim().length > 0;
    if (typeof value === "object") return Object.values(value as object).some((v) => isPresent(v));
    return true;
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    for (const field of pendingFields) {
      const value = formValues[fieldId(field)];
      if (field.is_required && !isPresent(value)) {
        newErrors[fieldId(field)] = t("eventRegister.fieldRequired", { field: fieldLabel(field.label, field.custom_field_slug ?? undefined) });
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (registerMutation.isPending || event?.has_ended || !validate()) return;
    setGeneralError("");

    const payload: RegisterForEventPayload = { extra_data: buildExtraData(pendingFields, formValues) };

    registerMutation.mutate(payload, {
      onSuccess: () => {
        router.replace({
          pathname: `/event/${slug}` as any,
          params: { registered: "1" },
        });
      },
      onError: (err: any) => {
        if (err.response?.status === 422) {
          const missingFields: (string | RegistrationRequirement)[] = err.response.data?.missing_fields ?? [];
          if (missingFields.length > 0) {
            const newErrors: Record<string, string> = {};
            missingFields.forEach((key) => {
              newErrors[typeof key === "string" ? key : fieldId(key)] = t("eventRegister.thisFieldRequired");
            });
            setErrors(newErrors);
            setGeneralError(t("eventRegister.missingData"));
          } else {
            const serverErrors = err.response.data?.errors;
            setGeneralError(serverErrors ? Object.values(serverErrors).flat().join("\n") : t("eventRegister.registerError"));
          }
        } else if (!err.response) {
          setGeneralError(t("errors.network"));
        } else if (err.response.status === 409 || err.response.status === 403) {
          // Full, already registered, ended, not allowed: the backend localizes the reason.
          setGeneralError(err.response.data?.message || t("eventRegister.genericError"));
        } else {
          setGeneralError(t("eventRegister.genericError"));
        }
      },
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScreenHeader back title={t("eventRegister.title")} size="compact" />
        <SkeletonRows leading="none" style={styles.scrollContent} />
      </SafeAreaView>
    );
  }

  if (error || !form || !event) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ScreenHeader back title={t("eventRegister.title")} size="compact" />
        <LoadErrorState onRetry={() => { void formQuery.refetch(); void eventQuery.refetch(); }} />
      </SafeAreaView>
    );
  }

  const allSatisfied = pendingFields.length === 0;
  const joinsWaitlist = !!form.capacity_status?.would_be_waitlist;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* An inner screen: a plain bar, then the step's question. */}
      <ScreenHeader back title={t("eventRegister.title")} size="compact" style={styles.header} />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.summary}>
            <DateBlock iso={event.starts_at} tone="muted" />
            <View style={styles.flex}>
              <Text style={styles.eventTitle} accessibilityRole="header">{event.title}</Text>
              <Text style={styles.description}>{formatWeekdayClock(event.starts_at, i18n.language)}</Text>
            </View>
          </View>
          <Text style={styles.description}>{t("eventRegister.privacy")}</Text>
          <Text style={styles.question} accessibilityRole="header" maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}>
            {allSatisfied ? t("eventRegister.title") : t("eventRegister.question")}
          </Text>
          {joinsWaitlist && (
            <Notice kind="info" message={t("eventRegister.waitlistNotice")} style={styles.notice} />
          )}

          {!allSatisfied && (
            <Notice
              kind="info"
              message={t("eventRegister.progress", { satisfied: satisfiedCount, total: totalCount, pending: pendingFields.length })}
              style={styles.notice}
            />
          )}

          {allSatisfied && (
            <Notice kind="positive" message={t("eventRegister.allSet")} style={styles.notice} />
          )}

          {generalError ? (
            <Notice kind="negative" message={generalError} style={styles.notice} />
          ) : null}

          {pendingFields.map((field) => {
            const id = fieldId(field);
            return (
              <DynamicProfileField
                key={id}
                requirement={field}
                value={formValues[id]}
                onChange={(next) => {
                  setFormValues((prev) => ({ ...prev, [id]: next }));
                  setErrors((prev) => ({ ...prev, [id]: "" }));
                }}
                error={errors[id]}
              />
            );
          })}

          {registerMutation.isError && !generalError && (
            <Notice
              kind="negative"
              message={
                registerMutation.error instanceof Error
                  ? registerMutation.error.message
                  : t("eventRegister.submitError")
              }
              style={styles.notice}
            />
          )}

        </ScrollView>
        <TicketBar aboveTabBar={false} title={joinsWaitlist ? t("eventRegister.waitlistFact") : form.capacity_status?.max == null ? t("eventRegister.openSpots") : t("eventRegister.spotsLeft", { count: Math.max(0, form.capacity_status.max - form.capacity_status.current) })}>
          <Button title={t("eventRegister.submit")} onPress={handleSubmit} loading={registerMutation.isPending} disabled={event.has_ended} />
        </TicketBar>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingBottom: 0,
  },
  scrollContent: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
    paddingBottom: 160,
  },
  question: {
    ...textStyles.labelLarge,
    color: c.textPrimary,
    marginVertical: spacing.lg,
  },
  notice: {
    marginBottom: spacing.lg,
  },
  summary: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.lg },
  eventTitle: { ...textStyles.labelLarge, color: c.textPrimary },
  description: { ...textStyles.paragraphMedium, color: c.textSecondary },
});
