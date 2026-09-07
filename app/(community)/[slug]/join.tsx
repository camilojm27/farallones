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
import { colors } from "../../../constants/Colors";
import { spacing } from "../../../constants/spacing";
import { typography } from "../../../constants/typography";
import { Button } from "../../../components/ui";
import { DynamicProfileField } from "../../../components/DynamicProfileField";
import { useCommunityJoinForm, useRequestJoinCommunity } from "../../../hooks/useCommunity";
import type { RegistrationRequirement } from "../../../types";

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
        <ActivityIndicator size="large" color={colors.mountainPurple} />
      </SafeAreaView>
    );
  }

  if (!form) {
    return (
      <SafeAreaView style={styles.centered} edges={["top"]}>
        <Ionicons name="alert-circle-outline" size={42} color={colors.gray} />
        <Text style={styles.emptyTitle}>{t("join.loadError")}</Text>
        <Button title={t("common.back")} variant="secondary" onPress={() => router.back()} style={styles.centerButton} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => router.back()} accessibilityLabel={t("common.back")}>
          <Ionicons name="chevron-back" size={22} color={colors.rockGray} />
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
              <Ionicons name="checkmark-circle-outline" size={20} color={colors.trailGreen} />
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
              placeholderTextColor={colors.gray}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.mistWhite,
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
    backgroundColor: colors.mistWhite,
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
    borderBottomColor: colors.lightGray,
    backgroundColor: colors.white,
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
    color: colors.rockGray,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing["3xl"],
  },
  introCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lightGray,
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  kicker: {
    fontSize: typography.sizes.xs,
    color: colors.gray,
    fontWeight: typography.weights.medium,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  communityName: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.rockGray,
    marginBottom: spacing.sm,
  },
  introText: {
    fontSize: typography.sizes.sm,
    color: colors.gray,
    lineHeight: 20,
  },
  summaryBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 8,
    backgroundColor: "rgba(90, 140, 111, 0.1)",
    marginBottom: spacing.lg,
  },
  summaryText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.rockGray,
    lineHeight: 20,
  },
  errorBox: {
    backgroundColor: "rgba(255, 107, 107, 0.1)",
    borderLeftWidth: 3,
    borderLeftColor: colors.adventureCoral,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorText: {
    color: colors.adventureCoral,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    lineHeight: 20,
  },
  emptyTitle: {
    fontSize: typography.sizes.base,
    color: colors.rockGray,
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
    color: colors.gray,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  messageInput: {
    minHeight: 96,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lightGray,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    color: colors.rockGray,
    fontSize: typography.sizes.sm,
    lineHeight: 20,
  },
  submitButton: {
    marginTop: spacing.sm,
  },
});
