import React from "react";
import type { TextInputProps } from "react-native";
import { Input } from "./ui";

interface Props extends TextInputProps {
  label: string;
  errors?: string[];
  isPassword?: boolean;
  hint?: string;
}

/** A react-hook-form friendly `Input`: takes the list of messages Zod returns. */
export default function FormTextField({ errors = [], ...rest }: Props) {
  return <Input error={errors.length > 0 ? errors.join("\n") : undefined} {...rest} />;
}
