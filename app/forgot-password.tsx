import {
  View,
  Text,
  SafeAreaView,
  StyleSheet,
  Platform,
  TouchableOpacity,
  KeyboardAvoidingView,
} from "react-native";
import React, { useState } from "react";
import { router } from "expo-router";
import FormTextField from "../components/FormTextField";
import { Button } from "../components/ui";
import { sendPasswordResetLink } from "../services/AuthService";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../constants/Colors";
import { spacing } from "../constants/spacing";
import { typography } from "../constants/typography";

const ForgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
});

type ForgotPasswordFormData = z.infer<typeof ForgotPasswordSchema>;

export default function ForgotPassword() {
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(ForgotPasswordSchema),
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
          setError("email", { message: "Please enter a valid email address." });
        }
      } else if (!error.response) {
        setError("email", { message: "Cannot reach the server. Please check your connection." });
      } else {
        setError("email", { message: "An unexpected error occurred. Please try again." });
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
            <Ionicons name="mail-outline" size={40} color={COLORS.white} />
          </View>
          <Text style={styles.title}>¿Olvidaste tu contraseña?</Text>
          <Text style={styles.subtitle}>
            Ingresa tu correo y te enviaremos un enlace de recuperación.
          </Text>
        </View>

        {successMessage ? (
          <View style={styles.successContainer}>
            <Ionicons name="checkmark-circle" size={24} color={COLORS.success} style={styles.successIcon} />
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
        ) : null}

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormTextField
              label="Correo electrónico"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              keyboardType="email-address"
              errors={errors.email ? [errors.email.message!] : []}
            />
          )}
        />

        <Button
          title="Enviar enlace"
          onPress={handleSubmit(handleForgotPassword)}
          variant="primary"
          loading={isLoading}
          style={{ marginTop: spacing.lg }}
        />

        <TouchableOpacity
          style={styles.backLink}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
          <Text style={styles.backText}>Volver a iniciar sesión</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.background,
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
    backgroundColor: COLORS.primary,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.xl,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontSize: typography.sizes["3xl"],
    fontWeight: typography.weights.bold,
    color: COLORS.text,
    marginTop: spacing.sm,
    textAlign: "center",
  },
  subtitle: {
    fontSize: typography.sizes.base,
    color: COLORS.gray,
    marginTop: spacing.sm,
    textAlign: "center",
    lineHeight: typography.lineHeights.normal * typography.sizes.base,
  },
  successContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "rgba(90, 140, 111, 0.1)",
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.xl,
    gap: 10,
    borderWidth: 1,
    borderColor: "rgba(90, 140, 111, 0.3)",
  },
  successIcon: {
    marginTop: 2,
  },
  successText: {
    color: COLORS.success,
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
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: typography.weights.bold,
  },
});