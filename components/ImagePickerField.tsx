import React from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import { useTheme } from "../hooks/useTheme";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useImageUpload } from "../hooks/useImageUpload";
import type { MediaPurpose } from "../services/MediaService";
import { spacing } from "../constants/spacing";
import { typography } from "../constants/typography";
import type { ThemeTokens } from "../theme";

interface Props {
  label: string;
  purpose: MediaPurpose;
  /** Community slug or event slug, depending on the purpose. */
  community?: string;
  event?: string;
  /** URL the API already serves for the stored image, if any. */
  currentUrl?: string | null;
  /** Fires with the object key to persist, or null when the user clears it. */
  onChange: (key: string | null) => void;
  /** `avatar` crops to a square; `cover` keeps a wide banner. */
  shape?: "avatar" | "cover";
}

/**
 * Picks an image, shrinks it, uploads it straight to object storage and hands
 * back the key to persist. Shows the freshly picked file immediately so the
 * choice feels applied before the form is even saved.
 */
export function ImagePickerField({
  label,
  purpose,
  community,
  event,
  currentUrl,
  onChange,
  shape = "cover",
}: Props) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { pick, reset, isUploading, error, localUri } = useImageUpload(purpose, {
    community,
    event,
  });

  const preview = localUri ?? currentUrl ?? null;
  const isAvatar = shape === "avatar";

  const handlePick = async () => {
    const key = await pick();

    if (key !== null) {
      onChange(key);
    }
  };

  const handleRemove = () => {
    reset();
    onChange(null);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity
        style={[styles.frame, isAvatar ? styles.frameAvatar : styles.frameCover]}
        onPress={handlePick}
        disabled={isUploading}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={preview ? t("image.change") : t("image.choose")}
      >
        {preview ? (
          <Image
            source={{ uri: preview }}
            style={[styles.image, isAvatar ? styles.frameAvatar : styles.frameCover]}
          />
        ) : (
          <View style={styles.empty}>
            <Ionicons name="image-outline" size={isAvatar ? 26 : 32} color={c.textSecondary} />
            {!isAvatar && <Text style={styles.emptyText}>{t("image.choose")}</Text>}
          </View>
        )}

        {isUploading && (
          <View style={styles.progress}>
            <ActivityIndicator color={c.onImage} />
            <Text style={styles.progressText}>{t("image.uploading")}</Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.actions}>
        <TouchableOpacity onPress={handlePick} disabled={isUploading} hitSlop={8}>
          <Text style={styles.action}>{preview ? t("image.change") : t("image.choose")}</Text>
        </TouchableOpacity>

        {preview && !isUploading && (
          <TouchableOpacity onPress={handleRemove} hitSlop={8}>
            <Text style={styles.remove}>{t("image.remove")}</Text>
          </TouchableOpacity>
        )}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      marginBottom: spacing.lg,
    },
    label: {
      color: c.textPrimary,
      fontWeight: typography.weights.semibold,
      marginBottom: spacing.xs,
      fontSize: typography.sizes.sm,
    },
    frame: {
      overflow: "hidden",
      backgroundColor: c.surfaceMuted,
      borderWidth: 1,
      borderColor: c.inputBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    frameCover: {
      width: "100%",
      height: 140,
      borderRadius: 12,
    },
    frameAvatar: {
      width: 96,
      height: 96,
      borderRadius: 48,
    },
    image: {
      resizeMode: "cover",
    },
    empty: {
      alignItems: "center",
      gap: 6,
    },
    emptyText: {
      color: c.textSecondary,
      fontSize: typography.sizes.sm,
    },
    progress: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: c.overlayOnImage,
    },
    progressText: {
      color: c.onImage,
      fontSize: typography.sizes.xs,
      fontWeight: typography.weights.semibold,
    },
    actions: {
      flexDirection: "row",
      gap: spacing.lg,
      marginTop: spacing.sm,
    },
    action: {
      color: c.brand,
      fontSize: typography.sizes.sm,
      fontWeight: typography.weights.semibold,
    },
    remove: {
      color: c.dangerText,
      fontSize: typography.sizes.sm,
      fontWeight: typography.weights.medium,
    },
    error: {
      color: c.dangerText,
      marginTop: spacing.xs,
      fontSize: typography.sizes.xs,
      fontWeight: typography.weights.medium,
    },
  });
