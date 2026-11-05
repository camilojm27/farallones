import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import { Icon } from "../../../../../components/ui/Icon";
import { useTranslation } from "react-i18next";
import { spacing } from "../../../../../constants/spacing";
import { textStyles } from "../../../../../constants/typography";
import { radii } from "../../../../../constants/radii";
import { Button, Notice, ScreenHeader } from "../../../../../components/ui";
import { DynamicProfileField } from "../../../../../components/DynamicProfileField";
import { useCommunityJoinForm, useRequestJoinCommunity } from "../../../../../hooks/useCommunity";
import type { RegistrationRequirement } from "../../../../../types";
import { useThemedStyles } from "../../../../../hooks/useThemedStyles";
import { useTheme } from "../../../../../hooks/useTheme";
import type { ThemeTokens } from "../../../../../theme";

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
        pathname: `/community/${slug}` as any,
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
        <Icon name="alert-circle-outline" size={40} color={c.textPrimary} />
        <Text style={styles.emptyTitle}>{t("join.loadError")}</Text>
        <Button title={t("common.back")} variant="secondary" onPress={() => router.back()} style={styles.centerButton} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader back />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.intro}>
            <Text style={styles.kicker}>{t("join.kicker")}</Text>
            <Text style={styles.communityName} accessibilityRole="header">{form.community.name}</Text>
            <Text style={styles.introText}>{t("join.intro")}</Text>
          </View>

          {requirements.length > 0 && (
            <Notice
              kind="positive"
              message={t("join.progress", {
                satisfied: satisfiedCount,
                total: requirements.length,
                pending: pendingFields.length,
              })}
              style={styles.notice}
            />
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
              placeholderTextColor={c.inputPlaceholder}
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
    minWidth: 160,
  },
  scrollContent: {
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing["3xl"],
  },
  intro: {
    marginBottom: spacing.xl,
  },
  kicker: {
    ...textStyles.labelSmall,
    color: c.brand,
    marginBottom: spacing.xs,
  },
  communityName: {
    ...textStyles.headingLarge,
    color: c.textPrimary,
    marginBottom: spacing.sm,
  },
  introText: {
    ...textStyles.paragraphMedium,
    color: c.textSecondary,
  },
  notice: {
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    ...textStyles.labelLarge,
    color: c.textPrimary,
    textAlign: "center",
  },
  messageBlock: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  messageLabel: {
    ...textStyles.labelSmall,
    color: c.textPrimary,
    marginBottom: spacing.sm,
  },
  messageInput: {
    ...textStyles.paragraphMedium,
    minHeight: 112,
    backgroundColor: c.inputBackground,
    borderRadius: radii.sm,
    padding: spacing.md,
    color: c.textPrimary,
  },
  submitButton: {
    marginTop: spacing.sm,
  },
});
