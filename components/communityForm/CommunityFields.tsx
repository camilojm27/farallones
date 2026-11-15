import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FormTextField from "../FormTextField";
import { SelectCards } from "../eventForm/SelectCard";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";
import { visibilityOptions, type CommunityFormValues } from "./schema";

/** Name and what the community is about. */
export function NameFields({
  control,
  errors,
  withPlaceholders = false,
}: {
  control: Control<CommunityFormValues>;
  errors: FieldErrors<CommunityFormValues>;
  withPlaceholders?: boolean;
}) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  return (
    <>
      <Controller
        control={control}
        name="name"
        render={({ field: { value, onChange, onBlur } }) => (
          <FormTextField
            label={t("createCommunity.nameLabel")}
            placeholder={withPlaceholders ? t("createCommunity.namePlaceholder") : undefined}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            errors={errors.name?.message ? [errors.name.message] : []}
          />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field: { value, onChange, onBlur } }) => (
          <FormTextField
            label={t("createCommunity.descriptionLabel")}
            placeholder={withPlaceholders ? t("createCommunity.descriptionPlaceholder") : undefined}
            value={value ?? ""}
            onChangeText={onChange}
            onBlur={onBlur}
            multiline
            numberOfLines={4}
            style={styles.textArea}
            errors={errors.description?.message ? [errors.description.message] : []}
          />
        )}
      />
    </>
  );
}

/** Who can get in, as the choice cards of "crear salida". */
export function AccessChoice({ control }: { control: Control<CommunityFormValues> }) {
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name="visibility"
      render={({ field: { value, onChange } }) => (
        <SelectCards options={visibilityOptions(t)} value={value} onChange={onChange} />
      )}
    />
  );
}

/** A section title on a single-page form: Plex Sans 700, never the display face. */
export function SectionTitle({ children }: { children: string }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Text style={styles.sectionTitle} accessibilityRole="header">
      {children}
    </Text>
  );
}

/**
 * The bottom edge of a task screen: the one main button, pinned, on the
 * page color with a hairline above. Task screens hide the tab bar, so it
 * clears the home indicator only.
 */
export function PinnedFooter({ children, hint }: { children: ReactNode; hint?: string }) {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
      {!!hint && <Text style={styles.footerHint}>{hint}</Text>}
      {children}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    textArea: {
      minHeight: 112,
      paddingTop: spacing.md,
      paddingBottom: spacing.md,
      textAlignVertical: "top",
    },
    sectionTitle: {
      ...textStyles.labelLarge,
      color: c.textPrimary,
      marginBottom: spacing.md,
    },
    footer: {
      paddingHorizontal: spacing.screen,
      paddingTop: spacing.md,
      gap: spacing.sm,
      backgroundColor: c.background,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    footerHint: {
      ...textStyles.paragraphXSmall,
      color: c.textSecondary,
      textAlign: "center",
    },
  });
