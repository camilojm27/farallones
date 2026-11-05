import { create as createAxios } from "axios";

import axios from "../utils/axios";

/** What an upload is for. Mirrors the backend's MediaPurpose enum. */
export type MediaPurpose = "community_avatar" | "community_cover" | "event_cover";

export interface SignUploadPayload {
  purpose: MediaPurpose;
  content_type: string;
  byte_size: number;
  /** Required for the community purposes. */
  community?: string;
  /** Required for the event purpose. */
  event?: string;
}

export interface SignedUpload {
  /** Object key chosen by the server. This is what gets persisted. */
  key: string;
  upload_url: string;
  /** Headers the PUT must replay verbatim or the object store refuses it. */
  headers: Record<string, string | null>;
  expires_at: string;
}

interface SingleResource<T> {
  data: T;
}

/**
 * The upload goes straight to object storage, so it must NOT travel through
 * the app's shared axios instance: that one attaches the Sanctum token to
 * every request and forces a JSON content type. Sending it would both break
 * the signature and hand our session token to a third party.
 */
const bareClient = createAxios();

export const MediaService = {
  sign: async (payload: SignUploadPayload): Promise<SignedUpload> => {
    const response = await axios.post<SingleResource<SignedUpload>>("/uploads/sign", payload);
    return response.data.data;
  },

  upload: async (signed: SignedUpload, fileUri: string, contentType: string): Promise<string> => {
    const file = await fetch(fileUri);
    const body = await file.blob();

    // Only the headers the signature covers, with the nulls dropped.
    const headers: Record<string, string> = { "Content-Type": contentType };
    Object.entries(signed.headers ?? {}).forEach(([name, value]) => {
      if (typeof value === "string" && value !== "") {
        headers[name] = value;
      }
    });

    await bareClient.put(signed.upload_url, body, {
      headers,
      // React Native Blobs are not recognized by Axios's default transform.
      // Forward the native Blob unchanged so the adapter sends image bytes.
      transformRequest: [(data) => data],
    });

    return signed.key;
  },
};
