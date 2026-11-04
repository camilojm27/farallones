import {
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
      router.replace((returnTo ?? "/(tabs)") as any);
    } catch (error: any) {
      if (error.response?.status === 422) {
        const errors = error.response.data?.errors;
        if (errors) {
          setGeneralError(Object.values(errors).flat().join("\n"));
        } else {
          setGeneralError(error.response.data?.message ?? t("auth.register.checkData"));
        }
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
    <SafeAreaView style={styles.wrapper}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AuthHeader
            icon="trail-sign"
            title={t("auth.register.title")}
            subtitle={t("auth.register.subtitle")}
          />

          {generalError ? (
            <Notice kind="negative" message={generalError} style={styles.notice} />
          ) : null}

          <Controller
            control={control}
            name="first_name"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormTextField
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
            render={({ field: { onChange, onBlur, value } }) => (
              <FormTextField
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
          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <FormTextField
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
            render={({ field: { onChange, onBlur, value } }) => (
              <FormTextField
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
            <TouchableOpacity onPress={() => router.push({ pathname: "/login", params: returnTo ? { returnTo } : {} })}>
              <Text style={styles.footerLink}>{t("auth.register.loginLink")}</Text>
            </TouchableOpacity>
          </View>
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
  container: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing["2xl"],
    paddingBottom: spacing.xl,
  },
  notice: {
    marginBottom: spacing.xl,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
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
    color: c.brand,
    marginLeft: spacing.xs,
  },
  submit: {
    marginTop: spacing.sm,
  },
});
