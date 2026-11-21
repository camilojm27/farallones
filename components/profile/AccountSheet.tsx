import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, Sheet, useToast } from "../ui";
import { CountrySelector } from "../CountrySelector";
import { FormField, SheetError, TextField } from "./FormBits";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { updateUser } from "../../services/AuthService";
import type { User } from "../../context/AuthContext";
import type { ThemeTokens } from "../../theme";

/**
 * Name, handle and contact (email, phone, country) plus an optional password
 * change, in one sheet with "Guardar cambios" as its Alba. Mount it with a new
 * `key` each time it opens so the draft starts from the saved user.
 */
export function AccountSheet({
  visible,
  onClose,
  onSaved,
  user,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
  user: User;
}) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const toast = useToast();
  const [firstName, setFirstName] = useState(user.first_name || "");
  const [lastName, setLastName] = useState(user.last_name || "");
  const [username, setUsername] = useState(user.username || "");
  const [phoneNumber, setPhoneNumber] = useState(user.phone_number || "");
  const [email, setEmail] = useState(user.email || "");
  const [country, setCountry] = useState(user.country_code || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError("");
    if (newPassword) {
      if (newPassword.length < 8) return setError(t("profile.passwordMin"));
      if (newPassword !== confirmPassword) return setError(t("profile.passwordsMismatch"));
      if (!currentPassword) return setError(t("profile.currentPasswordRequired"));
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        first_name: firstName,
        last_name: lastName,
        username: username || null,
        email,
        phone_number: phoneNumber || null,
        country_code: country || null,
      };
      if (newPassword && currentPassword) {
        payload.current_password = currentPassword;
        payload.password = newPassword;
        payload.password_confirmation = confirmPassword;
      }
      await updateUser(payload);
      await onSaved();
      toast.show(t("profile.accountSaved"));
      onClose();
    } catch (err: any) {
      if (err?.response?.status === 422) {
        const errors = err.response.data.errors || err.response.data.message;
        setError(typeof errors === "object" ? Object.values(errors).flat().join("\n") : String(errors));
      } else {
        setError(err?.response?.data?.message ?? t("profile.genericError"));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t("profile.accountTitle")}>
      <View style={styles.body}>
        <FormField label={t("profile.firstName")}>
          <TextField value={firstName} onChangeText={setFirstName} accessibilityLabel={t("profile.firstName")} />
        </FormField>
        <FormField label={t("profile.lastName")}>
          <TextField value={lastName} onChangeText={setLastName} accessibilityLabel={t("profile.lastName")} />
        </FormField>
        <FormField label={t("profile.username")}>
          <TextField
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            accessibilityLabel={t("profile.username")}
          />
        </FormField>
        <FormField label={t("profile.email")}>
          <TextField
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            accessibilityLabel={t("profile.email")}
          />
        </FormField>
        <FormField label={t("profile.phone")}>
          <TextField
            value={phoneNumber}
            onChangeText={setPhoneNumber}
            keyboardType="phone-pad"
            placeholder="+573000000000"
            accessibilityLabel={t("profile.phone")}
          />
          <Text style={styles.hint}>{t("profile.phoneHint")}</Text>
        </FormField>
        <FormField label={t("profile.country")}>
          <CountrySelector value={country} onChange={setCountry} />
        </FormField>

        <View style={styles.passwordIntro}>
          <Text style={styles.subtitle} accessibilityRole="header">
            {t("profile.changePassword")}
          </Text>
          <Text style={styles.hint}>{t("profile.changePasswordHint")}</Text>
        </View>
        <FormField label={t("profile.currentPassword")}>
          <TextField
            value={currentPassword}
            onChangeText={setCurrentPassword}
            secureTextEntry
            accessibilityLabel={t("profile.currentPassword")}
          />
        </FormField>
        <FormField label={t("profile.newPassword")}>
          <TextField
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            accessibilityLabel={t("profile.newPassword")}
          />
        </FormField>
        <FormField label={t("profile.confirmPassword")}>
          <TextField
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            accessibilityLabel={t("profile.confirmPassword")}
          />
        </FormField>
        <SheetError message={error} />
        <Button title={t("profile.saveChanges")} loading={saving} onPress={save} />
      </View>
    </Sheet>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    body: {
      gap: spacing.lg,
      paddingBottom: spacing.lg,
    },
    hint: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
    },
    passwordIntro: {
      gap: spacing.xs,
      marginTop: spacing.md,
    },
    subtitle: {
      ...textStyles.labelLarge,
      color: c.textPrimary,
    },
  });
