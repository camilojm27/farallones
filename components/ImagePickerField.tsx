import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Icon } from "./ui/Icon";
import { useTranslation } from "react-i18next";

import { useTheme } from "../hooks/useTheme";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useImageUpload, type PreparedImage } from "../hooks/useImageUpload";
import type { MediaPurpose } from "../services/MediaService";
import { spacing } from "../constants/spacing";
import { textStyles } from "../constants/typography";
import { radii } from "../constants/radii";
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
  onUploadingChange?: (uploading: boolean) => void;
  /** Stage a new resource's image until the resource has an ID. */
  onPreparedChange?: (image: PreparedImage | null) => void;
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
  onUploadingChange,
  onPreparedChange,
}: Props) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [removed, setRemoved] = useState(false);
  const { pick, reset, isUploading, error, localUri } = useImageUpload(
    purpose, { community, event }, onPreparedChange,
  );
  useEffect(() => {
    onUploadingChange?.(isUploading);
  }, [isUploading, onUploadingChange]);

  const preview = localUri ?? (removed ? null : currentUrl) ?? null;
  const isAvatar = shape === "avatar";

  const handlePick = async () => {
    const key = await pick();

    if (key !== null) {
      setRemoved(false);
      onChange(key);
    }
  };

  const handleRemove = () => {
    reset();
    setRemoved(true);
    onPreparedChange?.(null);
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
            accessibilityLabel={label}
            source={{ uri: preview }}
            style={[styles.image, isAvatar ? styles.frameAvatar : styles.frameCover]}
          />
        ) : (
          <View style={styles.empty}>
            <Icon name="image-outline" size={isAvatar ? 26 : 32} color={c.textPrimary} />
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
      ...textStyles.labelSmall,
      color: c.textPrimary,
      marginBottom: spacing.sm,
    },
    frame: {
      overflow: "hidden",
      backgroundColor: c.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    frameCover: {
      width: "100%",
      aspectRatio: 16 / 9,
      borderRadius: radii.md,
    },
    frameAvatar: {
      width: 96,
      height: 96,
      borderRadius: radii.lg,
    },
    image: {
      resizeMode: "cover",
    },
    empty: {
      alignItems: "center",
      gap: spacing.sm,
    },
    emptyText: {
      ...textStyles.labelSmall,
      color: c.textPrimary,
    },
    progress: {
      ...StyleSheet.absoluteFill,
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
      backgroundColor: c.overlayOnImage,
    },
    progressText: {
      ...textStyles.labelXSmall,
      color: c.onImage,
    },
    actions: {
      flexDirection: "row",
      gap: spacing.xl,
      marginTop: spacing.md,
    },
    action: {
      ...textStyles.labelSmall,
      color: c.brand,
    },
    remove: {
      ...textStyles.labelSmall,
      color: c.dangerText,
    },
    error: {
      ...textStyles.paragraphXSmall,
      color: c.dangerText,
      marginTop: spacing.sm,
    },
  });
