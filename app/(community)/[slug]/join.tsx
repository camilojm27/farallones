import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { Button } from "../../../components/ui";
import { DynamicProfileField } from "../../../components/DynamicProfileField";
import { useCommunityJoinForm, useRequestJoinCommunity } from "../../../hooks/useCommunity";
import type { RegistrationRequirement } from "../../../types";
import { useThemedStyles } from "../../../hooks/useThemedStyles";
import { useTheme } from "../../../hooks/useTheme";
import type { ThemeTokens } from "../../../theme";

type DynamicValue = string | number | string[] | Record<string, string> | null | undefined;

function fieldId(field: RegistrationRequirement): string {
  return field.field_key ?? `custom:${field.custom_field_id}`;
}

function isPresent(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.values(value as object).some((v) => isPresent(v));
  return true;
}

function fieldLabel(field: RegistrationRequirement): string {
  return field.label
    .replace(/^profile\.fields\./, "")
    .replace(/\.label$/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function CommunityJoinScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const formQuery = useCommunityJoinForm(slug);
  const requestJoin = useRequestJoinCommunity(slug ?? "");

  const [message, setMessage] = useState("");
  const [values, setValues] = useState<Record<string, DynamicValue>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");

  const form = formQuery.data;
  const requirements = useMemo(() => form?.field_requirements ?? [], [form?.field_requirements]);
  const pendingFields = useMemo(
    () => requirements.filter((field) => !field.already_satisfied),
    [requirements],
  );
  const satisfiedCount = requirements.length - pendingFields.length;

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    for (const field of pendingFields) {
      const id = fieldId(field);
      if (field.is_required && !isPresent(values[id])) {
        nextErrors[id] = t("join.fieldRequired", { field: fieldLabel(field) });
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildExtraData = (): Record<string, unknown> => {
    const extraData: Record<string, unknown> = {};
    const customFields: Record<string, unknown> = {};

    for (const field of pendingFields) {
      const value = values[fieldId(field)];
      if (!isPresent(value)) continue;

      if (field.field_key) {
        extraData[field.field_key] = value;
      } else if (field.custom_field_slug) {
        customFields[field.custom_field_slug] = value;
      }
    }

    if (Object.keys(customFields).length > 0) {
      extraData.custom_fields = customFields;
    }

    return extraData;
  };

  const submit = async () => {
    if (!validate()) return;
    setGeneralError("");

    try {
      await requestJoin.mutateAsync({
        message: message.trim() || null,
        extra_data: buildExtraData(),
        source: "mobile_app",
      });
      router.replace({
        pathname: `/(community)/${slug}` as any,
        params: { requestSent: "1" },
      });
    } catch (err: any) {
      if (err?.response?.status === 422) {
        const missing = err.response.data?.missing_fields ?? [];
        if (Array.isArray(missing) && missing.length > 0) {
          const nextErrors: Record<string, string> = {};
          for (const item of missing) {
            const id = item.field_key ?? `custom:${item.custom_field_id}`;
            nextErrors[id] = t("join.dataRequired");
          }
          setErrors(nextErrors);
          setGeneralError(t("join.missingData"));
          return;
        }

        const serverErrors = err.response.data?.errors;
        setGeneralError(
          serverErrors
            ? Object.values(serverErrors).flat().join("\n")
            : err.response.data?.message ?? t("join.checkData"),
        );
        return;
      }

      if (err?.response?.status === 409) {
        setGeneralError(err.response.data?.message ?? t("join.pendingRequest"));
        return;
      }

      setGeneralError(err?.response?.data?.message ?? t("join.sendError"));
    }
  };

  if (formQuery.isLoading) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <ActivityIndicator size="large" color={c.brand} />
      </SafeAreaView>
    );
  }

  if (!form) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <Ionicons name="alert-circle-outline" size={42} color={c.textSecondary} />
        <Text style={styles.emptyTitle}>{t("join.loadError")}</Text>
        <Button title={t("common.back")} variant="secondary" onPress={() => router.back()} style={styles.centerButton} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => router.back()} accessibilityLabel={t("common.back")}>
          <Ionicons name="chevron-back" size={22} color={c.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("join.title")}</Text>
        <View style={styles.headerButton} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.introCard}>
            <Text style={styles.kicker}>{t("join.kicker")}</Text>
            <Text style={styles.communityName}>{form.community.name}</Text>
            <Text style={styles.introText}>{t("join.intro")}</Text>
          </View>

          {requirements.length > 0 && (
            <View style={styles.summaryBox}>
              <Ionicons name="checkmark-circle-outline" size={20} color={c.successText} />
              <Text style={styles.summaryText}>
                {t("join.progress", {
                  satisfied: satisfiedCount,
                  total: requirements.length,
                  pending: pendingFields.length,
                })}
              </Text>
            </View>
          )}

          {generalError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{generalError}</Text>
            </View>
          ) : null}

          {pendingFields.map((field) => {
            const id = fieldId(field);
            return (
              <DynamicProfileField
                key={id}
                requirement={field}
                value={values[id]}
                onChange={(next) => setValues((prev) => ({ ...prev, [id]: next }))}
                error={errors[id]}
              />
            );
          })}

          <View style={styles.messageBlock}>
            <Text style={styles.messageLabel}>{t("join.messageLabel")}</Text>
            <TextInput
              style={styles.messageInput}
              value={message}
              onChangeText={setMessage}
              placeholder={t("join.messagePlaceholder")}
              placeholderTextColor={c.textSecondary}
              multiline
              textAlignVertical="top"
            />
          </View>

          <Button
            title={t("join.submit")}
            variant="primary"
            onPress={submit}
            loading={requestJoin.isPending}
            style={styles.submitButton}
          />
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
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: c.background,
  },
  centerButton: {
    minWidth: 140,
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
  headerButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: c.textPrimary,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing["3xl"],
  },
  introCard: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  kicker: {
    fontSize: typography.sizes.xs,
    color: c.textSecondary,
    fontWeight: typography.weights.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  communityName: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: c.textPrimary,
    marginBottom: spacing.sm,
  },
  introText: {
    fontSize: typography.sizes.sm,
    color: c.textSecondary,
    lineHeight: 20,
  },
  summaryBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 8,
    backgroundColor: c.successSubtle,
    marginBottom: spacing.lg,
  },
  summaryText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: c.textPrimary,
    lineHeight: 20,
  },
  errorBox: {
    backgroundColor: c.dangerSubtle,
    borderLeftWidth: 3,
    borderLeftColor: c.danger,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorText: {
    color: c.dangerText,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    lineHeight: 20,
  },
  emptyTitle: {
    fontSize: typography.sizes.base,
    color: c.textPrimary,
    fontWeight: typography.weights.semibold,
    textAlign: "center",
  },
  messageBlock: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  messageLabel: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  messageInput: {
    minHeight: 96,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    color: c.textPrimary,
    fontSize: typography.sizes.sm,
    lineHeight: 20,
  },
  submitButton: {
    marginTop: spacing.sm,
  },
});
