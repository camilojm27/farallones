import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "../../../../../components/ui/Icon";
import { useTranslation } from "react-i18next";
import { textStyles } from "../../../../../constants/typography";
import { spacing } from "../../../../../constants/spacing";
import { Button, Notice, ScreenHeader } from "../../../../../components/ui";
import { DynamicProfileField } from "../../../../../components/DynamicProfileField";
import { useEventRegistrationForm, useRegisterForEvent } from "../../../../../hooks/useEvent";
import { useState } from "react";
import type { RegisterForEventPayload, RegistrationRequirement } from "../../../../../types";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import { useTheme } from "../../../../../hooks/useTheme";
import type { ThemeTokens } from "../../../../../theme";

// Stable per-field key for local form state. Globals use their field_key;
// custom fields fall back to their id (they don't carry a field_key).
function fieldId(field: RegistrationRequirement): string {
  return field.field_key ?? `custom:${field.custom_field_id}`;
}

export default function RegisterScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const formQuery = useEventRegistrationForm(slug);
  const registerMutation = useRegisterForEvent(slug!);

  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");

  const form = formQuery.data;
  const loading = formQuery.isLoading;
  const error = formQuery.error;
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
        newErrors[fieldId(field)] = t("eventRegister.fieldRequired", { field: field.label });
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setGeneralError("");

    const extraData: Record<string, unknown> = {};
    for (const field of pendingFields) {
      if (field.field_key) {
        const value = formValues[fieldId(field)];
        if (isPresent(value)) {
          extraData[field.field_key] = value;
        }
      }
    }
    const payload: RegisterForEventPayload = { extra_data: extraData };

    registerMutation.mutate(payload, {
      onSuccess: () => {
        router.replace({
          pathname: `/event/${slug}` as any,
          params: { registered: "1" },
        });
      },
      onError: (err: any) => {
        if (err.response?.status === 422) {
          const missingFields: string[] = err.response.data?.missing_fields ?? [];
          if (missingFields.length > 0) {
            const newErrors: Record<string, string> = {};
            missingFields.forEach((key) => {
              newErrors[key] = t("eventRegister.thisFieldRequired");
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
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <ActivityIndicator size="large" color={c.brand} />
      </SafeAreaView>
    );
  }

  if (error || !form) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <Icon name="alert-circle-outline" size={40} color={c.textPrimary} />
        <Text style={styles.errorText}>{t("eventRegister.loadError")}</Text>
        <Button title={t("common.back")} variant="secondary" size="medium" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const allSatisfied = pendingFields.length === 0;
  const joinsWaitlist = !!form.capacity_status?.would_be_waitlist;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader back title={t("eventRegister.title")} size="compact" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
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
                value={formValues[id] as never}
                onChange={(next) =>
                  setFormValues((prev) => ({ ...prev, [id]: next }))
                }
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

          <Button
            title={t("eventRegister.submit")}
            onPress={handleSubmit}
            variant="primary"
            loading={registerMutation.isPending}
            style={styles.submit}
          />
          <View style={{ height: spacing["3xl"] }} />
        </ScrollView>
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: c.background,
    gap: spacing.md,
    padding: spacing.xl,
  },
  errorText: {
    ...textStyles.paragraphMedium,
    color: c.textSecondary,
    textAlign: "center",
  },
  scrollContent: {
    paddingHorizontal: spacing.screen,
  },
  notice: {
    marginBottom: spacing.xl,
  },
  submit: {
    marginTop: spacing.lg,
  },
});
