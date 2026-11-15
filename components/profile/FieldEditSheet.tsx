import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, ConfirmSheet, Sheet, useToast } from "../ui";
import { DynamicProfileField } from "../DynamicProfileField";
import { SheetError, serverMessage } from "./FormBits";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { useDeleteProfileField, useUpdateProfileData } from "../../hooks/useProfile";
import { definitionToRequirement, hasProfileValue } from "../../utils/profile";
import { fieldLabel } from "../../utils/labels";
import type { ProfileFieldDefinition } from "../../types";
import type { ThemeTokens } from "../../theme";

/**
 * Edits one catalog field in a sheet: the field and "Guardar", the screen's
 * Alba. Inside the completion flow it also says which step this is and lets
 * the person skip it. Clearing a value is confirmed in a sheet; results are
 * toasts and server errors a sentence above the button.
 *
 * Mount it with a `key` per field so its draft starts from the stored value.
 */
export function FieldEditSheet({
  definition,
  currentValue,
  step,
  onClose,
  onDone,
}: {
  definition: ProfileFieldDefinition | null;
  currentValue: unknown;
  /** Set inside the completion flow: which of the missing data this is. */
  step?: { index: number; total: number };
  onClose: () => void;
  /** After a save or a skip; the flow moves on, a single edit closes. */
  onDone: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const toast = useToast();
  const update = useUpdateProfileData();
  const remove = useDeleteProfileField();
  const [value, setValue] = useState<unknown>(currentValue);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!definition) return null;
  const label = fieldLabel(definition.i18n_label_key, definition.field_key);
  const inFlow = !!step && step.total > 1;
  const isLast = !step || step.index >= step.total - 1;

  const save = async () => {
    setError(null);
    try {
      await update.mutateAsync({ [definition.field_key]: value });
      if (isLast) toast.show(t("profile.fieldSaved"));
      onDone();
    } catch (err) {
      setError(serverMessage(err, t("profile.saveError")));
    }
  };

  const clear = async () => {
    setConfirmClear(false);
    try {
      await remove.mutateAsync(definition.field_key);
      toast.show(t("profile.fieldCleared"));
      onClose();
    } catch {
      toast.show(t("profile.deleteError"));
    }
  };

  return (
    <Sheet visible onClose={onClose} title={label}>
      <View style={styles.body}>
        {inFlow && (
          <Text style={styles.step}>{t("profile.stepOf", { current: step.index + 1, total: step.total })}</Text>
        )}
        <DynamicProfileField
          requirement={{ ...definitionToRequirement(definition, currentValue), label: "" }}
          value={value as never}
          onChange={(next) => setValue(next)}
        />
        <SheetError message={error} />
        <View style={styles.actions}>
          <Button
            title={inFlow && !isLast ? t("profile.saveAndNext") : t("profile.save")}
            onPress={save}
            loading={update.isPending}
            disabled={!hasProfileValue(value)}
          />
          {inFlow ? (
            <Button title={t("profile.skip")} variant="ghost" size="medium" onPress={onDone} />
          ) : hasProfileValue(currentValue) ? (
            <Button
              title={t("profile.clearValue")}
              variant="ghost"
              size="medium"
              onPress={() => setConfirmClear(true)}
            />
          ) : null}
        </View>
      </View>
      <ConfirmSheet
        visible={confirmClear}
        onClose={() => setConfirmClear(false)}
        title={t("profile.clearTitle")}
        message={t("profile.clearMessage", { field: label })}
        confirmLabel={t("profile.clear")}
        confirmVariant="danger"
        onConfirm={clear}
      />
    </Sheet>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    body: {
      gap: spacing.md,
      paddingBottom: spacing.lg,
    },
    step: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
    },
    actions: {
      gap: spacing.sm,
    },
  });
