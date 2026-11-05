import {
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import React, { useMemo, useState } from "react";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import FormTextField from "../components/FormTextField";
import { Button, Notice, ScreenHeader } from "../components/ui";
import { AuthHeader } from "../components/AuthHeader";
import { sendPasswordResetLink } from "../services/AuthService";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { spacing } from "../constants/spacing";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";

type ForgotPasswordFormData = {
  email: string;
};

export default function ForgotPassword() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const schema = useMemo(
    () => z.object({ email: z.string().email(t("auth.validation.emailInvalid")) }),
    [t]
  );

  const {
    control,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(schema),
  });

  async function handleForgotPassword(data: ForgotPasswordFormData) {
    setSuccessMessage(null);
    setIsLoading(true);
    try {
      const status = await sendPasswordResetLink(data.email);
      setSuccessMessage(status);
    } catch (error: any) {
      if (error.response?.status === 422) {
        const apiErrors = error.response.data?.errors?.email;
        if (apiErrors) {
          setError("email", { message: apiErrors[0] });
        } else {
          setError("email", { message: t("auth.validation.emailInvalid") });
        }
      } else if (!error.response) {
        setError("email", { message: t("errors.network") });
      } else {
        setError("email", { message: t("errors.unexpected") });
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.wrapper}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScreenHeader back={() => router.back()} style={styles.topBar} />
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        <AuthHeader
          icon="mail"
          title={t("auth.forgot.title")}
          subtitle={t("auth.forgot.subtitle")}
        />

        {successMessage ? (
          <Notice kind="positive" message={successMessage} style={styles.notice} />
        ) : null}

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormTextField
              label={t("auth.fields.email")}
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              keyboardType="email-address"
              errors={errors.email ? [errors.email.message!] : []}
            />
          )}
        />

        <Button
          title={t("auth.forgot.submit")}
          onPress={handleSubmit(handleForgotPassword)}
          variant="primary"
          loading={isLoading}
          style={styles.submit}
        />

        <Button
          title={t("auth.forgot.back")}
          onPress={() => router.back()}
          variant="ghost"
          style={styles.submit}
        />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  wrapper: {
    backgroundColor: c.background,
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    paddingBottom: 0,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  notice: {
    marginBottom: spacing.xl,
  },
  submit: {
    marginTop: spacing.sm,
  },
});
