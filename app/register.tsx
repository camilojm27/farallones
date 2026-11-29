import {
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
} from "react-native";
import { AuthNight } from "../components/auth/AuthNight";
import React, { useMemo, useState, useContext } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import FormTextField from "../components/FormTextField";
import { Button, Notice } from "../components/ui";
import { AuthHeader } from "../components/AuthHeader";
import { register, loadUser } from "../services/AuthService";
import { AuthContext } from "../context/AuthContext";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { spacing } from "../constants/spacing";
import { textStyles } from "../constants/typography";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";
import { sanitizeReturnTo } from "../utils/deepLinks";

type RegisterFormData = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  password_confirmation: string;
};

export default function Register() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { setUser } = useContext(AuthContext);
  // Set when a deep link needed a session first (FARA-24); only in-app paths.
  const returnTo = sanitizeReturnTo(useLocalSearchParams<{ returnTo?: string }>().returnTo);
  const [generalError, setGeneralError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const schema = useMemo(
    () =>
      z
        .object({
          first_name: z.string().min(1, t("auth.validation.firstNameRequired")),
          last_name: z.string().min(1, t("auth.validation.lastNameRequired")),
          email: z.string().email(t("auth.validation.emailInvalid")),
          password: z.string().min(8, t("auth.validation.passwordMin", { count: 8 })),
          password_confirmation: z.string(),
        })
        .refine((data) => data.password === data.password_confirmation, {
          message: t("auth.validation.passwordsMismatch"),
          path: ["password_confirmation"],
        }),
    [t]
  );

  const {
    control,
    handleSubmit,
    setFocus,
    setError,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(schema),
  });

  async function handleRegister(data: RegisterFormData) {
    setGeneralError("");
    setIsLoading(true);
    try {
      await register({
        ...data,
        device_name: `${Platform.OS} ${Platform.Version}`,
      });
      const user = await loadUser();
      setUser(user);
      router.replace((returnTo ?? "/(home)") as any);
    } catch (error: any) {
      if (error.response?.status === 422) {
        const apiErrors = error.response.data?.errors;
        for (const name of Object.keys(data) as (keyof RegisterFormData)[]) {
          if (apiErrors?.[name]?.[0]) setError(name, { message: apiErrors[name][0] });
        }
        setGeneralError(t(apiErrors?.email ? "auth.register.emailTaken" : "auth.register.checkData"));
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
            title={t("auth.register.title")}
          />

          {generalError ? (
            <Notice kind="negative" message={generalError} style={styles.notice} />
          ) : null}

          <Controller
            control={control}
            name="first_name"
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <FormTextField
                ref={ref}
                autoComplete="given-name"
                textContentType="givenName"
                autoCorrect={false}
                autoCapitalize="words"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("last_name")}

                label={t("auth.fields.firstName")}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                errors={errors.first_name ? [errors.first_name.message!] : []}
              />
            )}
          />
          <Controller
            control={control}
            name="last_name"
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <FormTextField
                ref={ref}
                autoComplete="family-name"
                textContentType="familyName"
                autoCorrect={false}
                autoCapitalize="words"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("email")}

                label={t("auth.fields.lastName")}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                errors={errors.last_name ? [errors.last_name.message!] : []}
              />
            )}
          />
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <FormTextField
                ref={ref}
                autoComplete="email"
                textContentType="emailAddress"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("password")}

                label={t("auth.fields.email")}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                keyboardType="email-address"
                errors={errors.email ? [errors.email.message!] : []}
              />
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <FormTextField
                ref={ref}
                autoComplete="new-password"
                textContentType="newPassword"
                autoCorrect={false}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => setFocus("password_confirmation")}

                label={t("auth.fields.password")}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                isPassword={true}
                errors={errors.password ? [errors.password.message!] : []}
              />
            )}
          />
          <Controller
            control={control}
            name="password_confirmation"
            render={({ field: { onChange, onBlur, value, ref } }) => (
              <FormTextField
                ref={ref}
                autoComplete="new-password"
                textContentType="newPassword"
                autoCorrect={false}
                returnKeyType="go"
                onSubmitEditing={() => void handleSubmit(handleRegister)()}

                label={t("auth.fields.passwordConfirm")}
                value={value}
                onBlur={onBlur}
                onChangeText={onChange}
                isPassword={true}
                errors={
                  errors.password_confirmation
                    ? [errors.password_confirmation.message!]
                    : []
                }
              />
            )}
          />

          <Button
            title={t("auth.register.submit")}
            onPress={handleSubmit(handleRegister)}
            variant="primary"
            loading={isLoading}
            style={styles.submit}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>{t("auth.register.haveAccount")}</Text>
            <TouchableOpacity accessibilityRole="button" style={{ minHeight: 48, justifyContent: "center" }} onPress={() => router.push({ pathname: "/login", params: returnTo ? { returnTo } : {} })}>
              <Text style={styles.footerLink}>{t("auth.register.loginLink")}</Text>
            </TouchableOpacity>
          </View>
    </AuthNight>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  notice: {
    marginBottom: spacing.xl,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: spacing.xl,
  },
  footerText: {
    ...textStyles.paragraphMedium,
    color: c.textSecondary,
  },
  footerLink: {
    ...textStyles.labelMedium,
    color: c.brandStrong,
    marginLeft: spacing.xs,
  },
  submit: {
    marginTop: spacing.sm,
  },
});
