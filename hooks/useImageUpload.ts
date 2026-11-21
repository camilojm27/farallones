import { useCallback, useState } from "react";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useTranslation } from "react-i18next";

import { MediaService, type MediaPurpose, type SignUploadPayload } from "../services/MediaService";

/**
 * Longest edge we upload. A phone photo is several megabytes and nothing in
 * the app renders wider than a cover, so shrinking first respects the user's
 * data plan and the storage bill without any visible loss.
 */
const MAX_EDGE = 2048;

/** Everything we send is re-encoded, so one content type covers every pick. */
const UPLOAD_CONTENT_TYPE = "image/jpeg";

export interface PreparedImage {
  uri: string;
  contentType: string;
  byteSize: number;
}

type Target = Pick<SignUploadPayload, "community" | "event">;

export function useImageUpload(
  purpose: MediaPurpose,
  target: Target,
  onPrepared?: (image: PreparedImage) => void,
) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localUri, setLocalUri] = useState<string | null>(null);

  const reset = useCallback(() => {
    setError(null);
    setLocalUri(null);
  }, []);

  /** Returns the object key to persist, or null if the user backed out. */
  const pick = useCallback(async (): Promise<string | null> => {
    setError(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      setError(t("image.permissionDenied"));
      return null;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
    });

    if (picked.canceled || picked.assets.length === 0) {
      return null;
    }

    const asset = picked.assets[0];
    setIsUploading(true);

    try {
      const longestEdge = Math.max(asset.width ?? 0, asset.height ?? 0);
      const context = ImageManipulator.ImageManipulator.manipulate(asset.uri);

      if (longestEdge > MAX_EDGE) {
        const landscape = (asset.width ?? 0) >= (asset.height ?? 0);
        context.resize(landscape ? { width: MAX_EDGE } : { height: MAX_EDGE });
      }

      const rendered = await context.renderAsync();
      const resized = await rendered.saveAsync({
        format: ImageManipulator.SaveFormat.JPEG,
        compress: 0.85,
      });

      const stat = await fetch(resized.uri);
      const byteSize = (await stat.blob()).size;

      if (onPrepared) {
        onPrepared({ uri: resized.uri, contentType: UPLOAD_CONTENT_TYPE, byteSize });
        setLocalUri(resized.uri);
        return null;
      }

      const signed = await MediaService.sign({
        purpose,
        content_type: UPLOAD_CONTENT_TYPE,
        byte_size: byteSize,
        ...target,
      });

      const key = await MediaService.upload(signed, resized.uri, UPLOAD_CONTENT_TYPE);
      setLocalUri(resized.uri);

      return key;
    } catch (err: any) {
      const message =
        err?.response?.data?.errors?.byte_size?.[0] ??
        err?.response?.data?.message ??
        t("image.uploadFailed");
      setError(message);
      return null;
    } finally {
      setIsUploading(false);
    }
  }, [purpose, target, t, onPrepared]);

  return { pick, reset, isUploading, error, localUri };
}
