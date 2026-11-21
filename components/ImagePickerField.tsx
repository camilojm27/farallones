import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from "react-native";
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
 * The proportion each cover really has where it is shown big: a community
 * cover is the full width by 240, an event poster the full width by 400.
 */
const COVER_ASPECT: Record<MediaPurpose, number> = {
  community_cover: 390 / 240,
  event_cover: 390 / 400,
  community_avatar: 1,
};
const AVATAR_SIZE = 96;

/**
 * Picks an image, shrinks it, uploads it straight to object storage and hands
 * back the key to persist. Shows the freshly picked file immediately, at the
 * shape it will have (a wide cover, or the community's rounded square), so
 * the choice feels applied before the form is even saved.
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
  const frame = isAvatar ? styles.frameAvatar : [styles.frameCover, { aspectRatio: COVER_ASPECT[purpose] }];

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

  const overlay = isUploading ? (
    <View style={styles.progress} accessibilityLiveRegion="polite">
      <ActivityIndicator size="small" color={c.onImage} />
      <Text style={styles.progressText}>{t("image.uploading")}</Text>
    </View>
  ) : null;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      {preview ? (
        <View style={isAvatar ? styles.avatarRow : null}>
          <Pressable
            style={[styles.frame, frame]}
            onPress={handlePick}
            disabled={isUploading}
            accessibilityRole="button"
            accessibilityLabel={t("image.change")}
          >
            <Image accessibilityLabel={label} source={{ uri: preview }} style={[styles.image, frame]} />
            {overlay}
          </Pressable>

          <View style={[styles.actions, isAvatar && styles.actionsBeside]}>
            <Pressable onPress={handlePick} disabled={isUploading} hitSlop={8} accessibilityRole="button" style={styles.textAction}>
              <Text style={styles.action}>{t("image.change")}</Text>
            </Pressable>
            {!isUploading && (
              <Pressable onPress={handleRemove} hitSlop={8} accessibilityRole="button" style={styles.textAction}>
                <Text style={styles.action}>{t("image.remove")}</Text>
              </Pressable>
            )}
          </View>
        </View>
      ) : (
        <Pressable
          style={({ pressed }) => [styles.empty, pressed && styles.emptyPressed]}
          onPress={handlePick}
          disabled={isUploading}
          accessibilityRole="button"
          accessibilityLabel={t("image.choose")}
        >
          <Text style={styles.emptyText}>{isAvatar ? t("image.emptyAvatar") : t("image.emptyCover")}</Text>
          <Text style={styles.action}>{t("image.choose")}</Text>
          {overlay}
        </Pressable>
      )}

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
    },
    frameCover: {
      width: "100%",
      borderRadius: radii.poster,
    },
    frameAvatar: {
      width: AVATAR_SIZE,
      height: AVATAR_SIZE,
      borderRadius: radii.card,
    },
    image: {
      resizeMode: "cover",
    },
    avatarRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.lg,
    },
    empty: {
      overflow: "hidden",
      borderRadius: radii.card,
      backgroundColor: c.surfaceMuted,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.lg,
      gap: spacing.sm,
    },
    emptyPressed: {
      opacity: 0.85,
    },
    emptyText: {
      ...textStyles.paragraphSmall,
      color: c.textPrimary,
    },
    progress: {
      ...StyleSheet.absoluteFill,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
      backgroundColor: c.overlayOnImage,
    },
    progressText: {
      ...textStyles.labelSmall,
      color: c.onImage,
    },
    actions: {
      flexDirection: "row",
      gap: spacing.xl,
      marginTop: spacing.xs,
    },
    actionsBeside: {
      marginTop: 0,
    },
    textAction: {
      minHeight: 44,
      justifyContent: "center",
    },
    action: {
      ...textStyles.labelSmall,
      color: c.brandStrong,
    },
    error: {
      ...textStyles.paragraphXSmall,
      color: c.dangerText,
      marginTop: spacing.sm,
    },
  });
