import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Avatar, Button } from '../ui';
import { Icon } from '../ui/Icon';
import { ExtraDataList } from '../ExtraDataList';
import { countryName, docTypeLabel } from '../../utils/labels';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { useTheme } from '../../hooks/useTheme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import type { PendingVerification, PendingVerificationDoc } from '../../types';

/** `profile.fields.blood_type.label` or `blood_type` → `blood_type`, the key `ExtraDataList` labels. */
export function bareFieldKey(key: string): string {
    return key.replace(/^profile\.fields\./, '').replace(/\.label$/, '');
}

/** The declared values as an `extra_data`-shaped record, so they read as the same fact rows. */
export function declaredData(item: PendingVerification): Record<string, unknown> {
    return Object.fromEntries(item.org_verified_data.global.map((row) => [bareFieldKey(row.field_key), row.value]));
}

/** One pending verification: who, what to check, and the two answers. */
export function VerificationBlock({
    item,
    name,
    busy,
    disabled,
    onApprove,
    onReject,
}: {
    item: PendingVerification;
    name: string;
    busy: boolean;
    disabled: boolean;
    onApprove: (docIds: number[]) => void;
    onReject: () => void;
}) {
    const { t } = useTranslation();
    const styles = useThemedStyles(makeStyles);
    const { global, identity_documents: docs } = item.org_verified_data;
    const [checked, setChecked] = useState<Record<number, boolean>>({});
    const selectedDocIds = docs.filter((d) => checked[d.id]).map((d) => d.id);
    const nothingToCheck = global.length === 0 && docs.length === 0;

    return (
        <View style={styles.block}>
            <View style={styles.who}>
                <Avatar name={name} size={44} />
                <View style={styles.whoText}>
                    <Text style={styles.name} numberOfLines={2}>{name}</Text>
                    <Text style={styles.sentence}>
                        {nothingToCheck
                            ? t('verifications.noData')
                            : docs.length > 0
                              ? t('verifications.whatDocs')
                              : t('verifications.whatData')}
                    </Text>
                </View>
            </View>

            {global.length > 0 ? <ExtraDataList data={declaredData(item)} /> : null}

            {docs.length > 0 ? (
                <View>
                    <Text style={styles.docsHint}>{t('verifications.docsHint')}</Text>
                    {docs.map((doc) => (
                        <DocRow
                            key={doc.id}
                            doc={doc}
                            checked={!!checked[doc.id]}
                            onToggle={() => setChecked((prev) => ({ ...prev, [doc.id]: !prev[doc.id] }))}
                        />
                    ))}
                </View>
            ) : null}

            <View style={styles.actions}>
                <Button
                    title={t('verifications.approve')}
                    variant="inverse"
                    size="small"
                    loading={busy}
                    disabled={disabled}
                    onPress={() => onApprove(selectedDocIds)}
                />
                <Button title={t('verifications.reject')} variant="ghost" size="small" disabled={disabled} onPress={onReject} />
            </View>
        </View>
    );
}

function DocRow({ doc, checked, onToggle }: { doc: PendingVerificationDoc; checked: boolean; onToggle: () => void }) {
    const { tokens: c } = useTheme();
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const alreadyVerified = !!doc.verified_at;
    const title = t('verifications.docTitle', { type: docTypeLabel(doc.document_type), number: doc.document_number });
    const sentence = alreadyVerified
        ? t('verifications.docAlreadyVerified')
        : t('verifications.docCountry', { country: countryName(doc.country_code) });

    return (
        <Pressable
            style={({ pressed }) => [styles.docRow, pressed && styles.pressed]}
            onPress={onToggle}
            disabled={alreadyVerified}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: alreadyVerified || checked, disabled: alreadyVerified }}
            accessibilityLabel={`${title}. ${sentence}`}
        >
            <Icon
                name={alreadyVerified || checked ? 'checkbox' : 'square-outline'}
                size={24}
                color={alreadyVerified ? c.textSecondary : checked ? c.brandStrong : c.borderStrong}
            />
            <View style={styles.docText}>
                <Text style={styles.docTitle}>{title}</Text>
                <Text style={styles.sentence}>{sentence}</Text>
            </View>
        </Pressable>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        block: {
            paddingVertical: spacing.lg,
            gap: spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: c.border,
        },
        who: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
        whoText: { flex: 1, gap: 2 },
        name: { ...textStyles.labelMedium, color: c.textPrimary },
        sentence: { ...textStyles.paragraphSmall, color: c.textSecondary },
        docsHint: { ...textStyles.paragraphSmall, color: c.textSecondary, marginBottom: spacing.xs },
        docRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingVertical: spacing.sm },
        pressed: { opacity: 0.7 },
        docText: { flex: 1, gap: 2 },
        docTitle: { ...textStyles.labelSmall, color: c.textPrimary },
        actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    });
