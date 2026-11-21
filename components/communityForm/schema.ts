import type { TFunction } from "i18next";
import { z } from "zod";
import type { CommunityVisibility } from "../../types";
import type { SelectOption } from "../eventForm/SelectCard";

export interface CommunityFormValues {
  name: string;
  description?: string;
  visibility: CommunityVisibility;
  avatar_key?: string | null;
  cover_key?: string | null;
}

/** The same rules for creating and editing a community. */
export function communitySchema(t: TFunction) {
  return z.object({
    name: z.string().min(2, t("createCommunity.vNameMin")).max(120, t("createCommunity.vNameMax")),
    description: z.string().max(5000, t("createCommunity.vTooLong")).optional().or(z.literal("")),
    visibility: z.enum(["public_request", "private_invite"]),
    avatar_key: z.string().nullable().optional(),
    cover_key: z.string().nullable().optional(),
  });
}

/** Who can get in, each with the consequence spelled out. */
export function visibilityOptions(t: TFunction): SelectOption[] {
  return [
    {
      value: "public_request",
      title: t("createCommunity.publicTitle"),
      subtitle: t("createCommunity.publicSubtitle"),
    },
    {
      value: "private_invite",
      title: t("createCommunity.privateTitle"),
      subtitle: t("createCommunity.privateSubtitle"),
    },
  ];
}

/** A server 422 as one readable sentence per problem. */
export function serverErrorMessage(error: any, fallback: string): string {
  const validationErrors = error?.response?.data?.errors;
  if (validationErrors) return Object.values(validationErrors).flat().join("\n");
  return error?.response?.data?.message || fallback;
}
