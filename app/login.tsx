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
import { loadUser, login } from "../services/AuthService";
import { AuthContext } from "../context/AuthContext";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { spacing } from "../constants/spacing";
import { textStyles } from "../constants/typography";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";
import { sanitizeReturnTo } from "../utils/deepLinks";

type LoginFormData = {
  email: string;
  password: string;
};

export default function Login() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { setUser } = useContext(AuthContext);
  // Set when a deep link needed a session first (FARA-24); only in-app paths.
  const returnTo = sanitizeReturnTo(useLocalSearchParams<{ returnTo?: string }>().returnTo);
  const [generalError, setGeneralError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        email: z.email(t("auth.validation.emailInvalid")),
        password: z.string().min(8, t("auth.validation.passwordMin", { count: 8 })),
      }),
    [t]
  );

  const {
    control,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(schema),
  });

  async function handleLogin(data: LoginFormData) {
    setGeneralError("");
    setIsLoading(true);
    try {
      await login({
        ...data,
        device_name: `${Platform.OS} ${Platform.Version}`,
      });
      const user = await loadUser();
      setUser(user);
      router.replace((returnTo ?? "/(home)") as any);
    } catch (error: any) {
      if (error.response?.status === 422 || error.response?.status === 401) {
        setGeneralError(t(["auth.login.credentials", "errors.credentials"]));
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
          title={t("auth.login.title")}
        />

        {generalError ? (
          <Notice kind="negative" message={generalError} style={styles.notice} />
        ) : null}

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
              autoComplete="current-password"
              textContentType="password"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={() => void handleSubmit(handleLogin)()}

              label={t("auth.fields.password")}
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              isPassword={true}
              errors={errors.password ? [errors.password.message!] : []}
            />
          )}
        />
        <TouchableOpacity
          accessibilityRole="button" style={styles.forgotPassword}
          onPress={() => router.push("/forgot-password")}
        >
          <Text style={styles.forgotPasswordText}>{t("auth.login.forgot")}</Text>
        </TouchableOpacity>

        <Button
          title={t("auth.login.submit")}
          onPress={handleSubmit(handleLogin)}
          variant="primary"
          loading={isLoading}
        />

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t("auth.login.noAccount")}</Text>
          <TouchableOpacity accessibilityRole="button" style={{ minHeight: 48, justifyContent: "center" }} onPress={() => router.push({ pathname: "/register", params: returnTo ? { returnTo } : {} })}>
            <Text style={styles.footerLink}>{t("auth.login.registerLink")}</Text>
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
  forgotPassword: {
    alignSelf: "flex-start",
    marginTop: -spacing.sm,
    marginBottom: spacing.xl,
    minHeight: 48,
    justifyContent: "center",
  },
  forgotPasswordText: {
    ...textStyles.labelSmall,
    color: c.brandStrong,
  },
});
