import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, ConfirmSheet, Sheet, useToast } from "../ui";
import { CountrySelector } from "../CountrySelector";
import { ToggleRow } from "../ToggleRow";
import { ChoiceChips, FormField, SheetError, TextField, serverMessage } from "./FormBits";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import {
  useCreateIdentityDocument,
  useDeleteIdentityDocument,
  useSetPrimaryIdentityDocument,
} from "../../hooks/useProfile";
import { docTypeLabel } from "../../utils/labels";
import { documentDetail, documentTitle } from "../../utils/profile";
import type { IdentityDocument } from "../../types";
import type { ThemeTokens } from "../../theme";

/** Types offered as chips; anything else goes through "Otro". */
const DOC_TYPES = ["CC", "CE", "TI", "PASSPORT"] as const;
const OTHER = "other";

/**
 * A saved document: what it is, and its two actions. Making it the primary
 * one is quiet (`inverse`); deleting it is confirmed in a sheet.
 */
export function DocumentSheet({ document, onClose }: { document: IdentityDocument | null; onClose: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const toast = useToast();
  const setPrimary = useSetPrimaryIdentityDocument();
  const remove = useDeleteIdentityDocument();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!document) return null;

  const makePrimary = async () => {
    try {
      await setPrimary.mutateAsync(document.id);
      toast.show(t("profile.docPrimarySet"));
      onClose();
    } catch (err) {
      toast.show(serverMessage(err, t("profile.saveError")));
    }
  };

  const destroy = async () => {
    setConfirmDelete(false);
    try {
      await remove.mutateAsync(document.id);
      toast.show(t("profile.docDeleted"));
      onClose();
    } catch {
      toast.show(t("profile.deleteError"));
    }
  };

  return (
    <Sheet visible onClose={onClose} title={documentTitle(document)}>
      <View style={styles.body}>
        <Text style={styles.text}>{documentDetail(document)}</Text>
        <View style={styles.actions}>
          {!document.is_primary && (
            <Button
              title={t("profile.makePrimary")}
              variant="inverse"
              onPress={makePrimary}
              loading={setPrimary.isPending}
            />
          )}
          <Button
            title={t("profile.deleteDoc")}
            variant="ghost"
            size="medium"
            textStyle={styles.dangerText}
            onPress={() => setConfirmDelete(true)}
          />
        </View>
      </View>
      <ConfirmSheet
        visible={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t("profile.deleteDocTitle")}
        message={t("profile.deleteDocMessage", { type: documentTitle(document), number: document.document_number })}
        confirmLabel={t("profile.deleteDoc")}
        confirmVariant="danger"
        onConfirm={destroy}
      />
    </Sheet>
  );
}

/** Adds an identity document: country, type as chips, number, and whether it is the primary one. */
export function AddDocumentSheet({
  visible,
  onClose,
  defaultCountry,
  isFirst,
}: {
  visible: boolean;
  onClose: () => void;
  defaultCountry: string;
  /** The first document is the primary one; the switch is not offered. */
  isFirst: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const toast = useToast();
  const create = useCreateIdentityDocument();
  const [country, setCountry] = useState(defaultCountry);
  const [docType, setDocType] = useState<string>("CC");
  const [otherType, setOtherType] = useState("");
  const [docNumber, setDocNumber] = useState("");
  const [makePrimary, setMakePrimary] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const typeOptions = [
    ...DOC_TYPES.map((key) => ({ key: key as string, label: docTypeLabel(key) })),
    { key: OTHER, label: t("profile.docTypeOther") },
  ];

  const reset = () => {
    setCountry(defaultCountry);
    setDocType("CC");
    setOtherType("");
    setDocNumber("");
    setMakePrimary(false);
    setError(null);
  };

  const submit = async () => {
    const type = docType === OTHER ? otherType.trim() : docType;
    if (!country.trim() || !type || !docNumber.trim()) {
      setError(t("profile.docIncompleteMessage"));
      return;
    }
    setError(null);
    try {
      await create.mutateAsync({
        country_code: country.trim().toUpperCase(),
        document_type: type.toUpperCase(),
        document_number: docNumber.trim(),
        is_primary: isFirst || makePrimary,
      });
      toast.show(t("profile.docSaved"));
      reset();
      onClose();
    } catch (err) {
      setError(serverMessage(err, t("profile.saveError")));
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t("profile.newDoc")}>
      <View style={styles.body}>
        <FormField label={t("profile.country")}>
          <CountrySelector value={country} onChange={setCountry} />
        </FormField>
        <FormField label={t("profile.docTypeLabel")}>
          <ChoiceChips
            label={t("profile.docTypeLabel")}
            options={typeOptions}
            value={docType}
            onChange={setDocType}
          />
          {docType === OTHER && (
            <TextField
              value={otherType}
              onChangeText={setOtherType}
              autoCapitalize="characters"
              maxLength={16}
              placeholder={t("profile.docTypeOtherPlaceholder")}
              accessibilityLabel={t("profile.docTypeOtherPlaceholder")}
            />
          )}
        </FormField>
        <FormField label={t("profile.number")}>
          <TextField
            value={docNumber}
            onChangeText={setDocNumber}
            autoCapitalize="characters"
            accessibilityLabel={t("profile.number")}
          />
        </FormField>
        {!isFirst && (
          <ToggleRow
            label={t("profile.markPrimary")}
            hint={t("profile.markPrimaryHint")}
            value={makePrimary}
            onChange={setMakePrimary}
          />
        )}
        <SheetError message={error} />
        <Button title={t("profile.saveDoc")} onPress={submit} loading={create.isPending} />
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
    text: {
      ...textStyles.paragraphMedium,
      color: c.textPrimary,
    },
    actions: {
      gap: spacing.sm,
    },
    dangerText: {
      color: c.dangerText,
    },
  });
