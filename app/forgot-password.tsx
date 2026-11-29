import {
  StyleSheet,
} from "react-native";
import { AuthNight } from "../components/auth/AuthNight";
import React, { useMemo, useState } from "react";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import FormTextField from "../components/FormTextField";
import { Button, Notice } from "../components/ui";
import { AuthHeader } from "../components/AuthHeader";
import { sendPasswordResetLink } from "../services/AuthService";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { spacing } from "../constants/spacing";
import { useThemedStyles } from "../hooks/useThemedStyles";

type ForgotPasswordFormData = {
  email: string;
};

export default function ForgotPassword() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState("");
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
    setGeneralError("");
    setIsLoading(true);
    try {
      await sendPasswordResetLink(data.email);
      setSuccessMessage(t("auth.forgot.sent", { email: data.email }));
    } catch (error: any) {
      if (error.response?.status === 422) {
        setGeneralError(t("auth.forgot.failed"));
        const apiErrors = error.response.data?.errors?.email;
        if (apiErrors) {
          setError("email", { message: apiErrors[0] });
        } else {
          setError("email", { message: t("auth.validation.emailInvalid") });
        }
      } else if (error.response?.status === 429) {
        setGeneralError(t("errors.tooManyAttempts"));
      } else if (!error.response) {
        setGeneralError(t("errors.network"));
      } else {
        setGeneralError(t("errors.unexpected"));
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthNight>
        <AuthHeader
          title={t(successMessage ? "auth.forgot.sentTitle" : "auth.forgot.title")}
          subtitle={!successMessage ? t("auth.forgot.subtitle") : undefined}
        />

        {successMessage ? (
          <Notice kind="positive" message={successMessage} style={styles.notice} />
        ) : null}

        {generalError ? <Notice kind="negative" message={generalError} style={styles.notice} /> : null}
        {!successMessage && <>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value, ref } }) => (
            <FormTextField
              ref={ref}
              autoComplete="email"
              textContentType="emailAddress"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={() => void handleSubmit(handleForgotPassword)()}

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

        </>}

        {successMessage && <Button title={t("auth.forgot.sentRetry")} variant="ghost" onPress={() => setSuccessMessage(null)} />}
        <Button
          title={t("auth.forgot.back")}
          onPress={() => router.back()}
          variant="ghost"
          style={styles.submit}
        />
    </AuthNight>
  );
}

const makeStyles = () =>
  StyleSheet.create({
  notice: {
    marginBottom: spacing.xl,
  },
  submit: {
    marginTop: spacing.sm,
  },
});
