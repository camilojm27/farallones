import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { typography } from "../../../constants/typography";
import { spacing } from "../../../constants/spacing";
import { Button } from "../../../components/ui";
import { DynamicProfileField } from "../../../components/DynamicProfileField";
import { useEventRegistrationForm, useRegisterForEvent } from "../../../hooks/useEvent";
import { useState } from "react";
import type { RegisterForEventPayload, RegistrationRequirement } from "../../../types";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTheme } from "../../../hooks/useTheme";
import type { ThemeTokens } from "../../../theme";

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
      onSuccess: (response) => {
        if (response.verification_status === "pending_verification") {
          router.replace({
            pathname: `/(event)/${slug}` as any,
            params: { registered: "1", pending: "1" },
          });
        } else {
          router.replace(`/(event)/${slug}`);
        }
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
        <Ionicons name="alert-circle-outline" size={48} color={c.textSecondary} />
        <Text style={styles.errorText}>{t("eventRegister.loadError")}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>{t("common.back")}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const allSatisfied = pendingFields.length === 0;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBack}>
          <Ionicons name="chevron-back" size={22} color={c.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("eventRegister.title")}</Text>
        <View style={styles.headerBack} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {!allSatisfied && (
            <View style={styles.summaryBox}>
              <Ionicons name="checkmark-circle-outline" size={20} color={c.successText} />
              <Text style={styles.summaryText}>
                {t("eventRegister.progress", { satisfied: satisfiedCount, total: totalCount, pending: pendingFields.length })}
              </Text>
            </View>
          )}

          {allSatisfied && (
            <View style={styles.allSetBox}>
              <Ionicons name="checkmark-circle" size={24} color={c.successText} />
              <Text style={styles.allSetText}>{t("eventRegister.allSet")}</Text>
            </View>
          )}

          {generalError ? (
            <View style={styles.errorBox}>
              <Text style={styles.generalErrorText}>{generalError}</Text>
            </View>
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
            <View style={styles.errorBox}>
              <Text style={styles.generalErrorText}>
                {registerMutation.error instanceof Error
                  ? registerMutation.error.message
                  : t("eventRegister.submitError")}
              </Text>
            </View>
          )}

          <Button
            title={t("eventRegister.submit")}
            onPress={handleSubmit}
            variant="primary"
            loading={registerMutation.isPending}
            style={{ marginTop: spacing.lg }}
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
  },
  errorText: {
    fontSize: typography.sizes.sm,
    color: c.textSecondary,
  },
  backLink: {
    fontSize: typography.sizes.sm,
    color: c.brand,
    fontWeight: typography.weights.semibold,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    backgroundColor: c.surface,
  },
  headerBack: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: c.textPrimary,
  },
  scrollContent: {
    padding: spacing.xl,
  },
  summaryBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    backgroundColor: c.successSubtle,
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.xl,
    borderLeftWidth: 3,
    borderLeftColor: c.success,
  },
  summaryText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
    lineHeight: 20,
  },
  allSetBox: {
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: c.successSubtle,
    padding: spacing.xl,
    borderRadius: 8,
    marginBottom: spacing.xl,
  },
  allSetText: {
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
    fontWeight: typography.weights.medium,
    textAlign: "center",
  },
  errorBox: {
    backgroundColor: c.dangerSubtle,
    padding: spacing.md,
    borderRadius: 6,
    marginBottom: spacing.lg,
    borderLeftWidth: 3,
    borderLeftColor: c.danger,
  },
  generalErrorText: {
    color: c.dangerText,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    lineHeight: 18,
  },
  fieldContainer: {
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  input: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
  },
  inputError: {
    borderColor: c.danger,
  },
  fieldError: {
    color: c.dangerText,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    marginTop: 4,
  },
});
