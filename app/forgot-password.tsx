import {
  View,
  Text,
  StyleSheet,
  Platform,
  TouchableOpacity,
  KeyboardAvoidingView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import React, { useMemo, useState } from "react";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import FormTextField from "../components/FormTextField";
import { Button } from "../components/ui";
import { sendPasswordResetLink } from "../services/AuthService";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Ionicons } from "@expo/vector-icons";
import { spacing } from "../constants/spacing";
import { typography } from "../constants/typography";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";

type ForgotPasswordFormData = {
  email: string;
};

export default function ForgotPassword() {
  const { tokens: c } = useTheme();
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
        style={styles.container}
      >
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="mail-outline" size={40} color={c.onBrand} />
          </View>
          <Text style={styles.title}>{t("auth.forgot.title")}</Text>
          <Text style={styles.subtitle}>{t("auth.forgot.subtitle")}</Text>
        </View>

        {successMessage ? (
          <View style={styles.successContainer}>
            <Ionicons name="checkmark-circle" size={24} color={c.successText} style={styles.successIcon} />
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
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
          style={{ marginTop: spacing.lg }}
        />

        <TouchableOpacity
          style={styles.backLink}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={16} color={c.brand} />
          <Text style={styles.backText}>{t("auth.forgot.back")}</Text>
        </TouchableOpacity>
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
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: spacing["2xl"],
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
    textAlign: "center",
  },
  subtitle: {
    fontSize: typography.sizes.base,
    color: c.textSecondary,
    marginTop: spacing.sm,
    textAlign: "center",
    lineHeight: typography.lineHeights.normal * typography.sizes.base,
  },
  successContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: c.successSubtle,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.xl,
    gap: 10,
    borderWidth: 1,
    borderColor: c.success,
  },
  successIcon: {
    marginTop: 2,
  },
  successText: {
    color: c.successText,
    fontSize: 15,
    fontWeight: typography.weights.semibold,
    flex: 1,
    lineHeight: 22,
  },
  backLink: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing["2xl"],
    gap: spacing.sm,
  },
  backText: {
    color: c.brand,
    fontSize: 15,
    fontWeight: typography.weights.bold,
  },
});