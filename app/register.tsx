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
import { Button } from "../components/ui";
import { register, loadUser } from "../services/AuthService";
import { AuthContext } from "../context/AuthContext";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Ionicons } from "@expo/vector-icons";
import { spacing } from "../constants/spacing";
import { typography } from "../constants/typography";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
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
  const { tokens: c } = useTheme();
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
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Ionicons name="trail-sign-outline" size={40} color={c.onBrand} />
            </View>
            <Text style={styles.title}>{t("auth.register.title")}</Text>
            <Text style={styles.subtitle}>{t("auth.register.subtitle")}</Text>
          </View>

          {generalError ? (
            <View style={styles.errorContainer}>
              <Text style={styles.generalError}>{generalError}</Text>
            </View>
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
            style={{ marginTop: spacing.xl }}
          />

          <View style={styles.loginLinkContainer}>
            <Text style={styles.loginText}>{t("auth.register.haveAccount")}</Text>
            <TouchableOpacity onPress={() => router.push({ pathname: "/login", params: returnTo ? { returnTo } : {} })}>
              <Text style={styles.loginLink}>{t("auth.register.loginLink")}</Text>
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
    justifyContent: "center",
    paddingHorizontal: spacing["2xl"],
    paddingVertical: spacing["3xl"],
  },
  header: {
    alignItems: "center",
    marginBottom: spacing["3xl"],
  },
  iconContainer: {
    width: 80,
    height: 80,
    backgroundColor: c.brand,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.xl,
    shadowColor: c.brand,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontSize: typography.sizes["3xl"],
    fontWeight: typography.weights.bold,
    color: c.textPrimary,
    marginTop: spacing.sm,
  },
  subtitle: {
    fontSize: typography.sizes.base,
    color: c.textSecondary,
    marginTop: spacing.sm,
  },
  errorContainer: {
    backgroundColor: c.dangerSubtle,
    padding: 14,
    borderRadius: 12,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: c.danger,
  },
  generalError: {
    color: c.dangerText,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    textAlign: "center",
  },
  loginLinkContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: spacing["2xl"],
  },
  loginText: {
    color: c.textSecondary,
    fontSize: 15,
  },
  loginLink: {
    color: c.brand,
    fontSize: 15,
    fontWeight: typography.weights.bold,
    marginLeft: spacing.xs,
  },
});