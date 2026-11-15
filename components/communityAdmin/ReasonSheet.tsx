import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Input, Sheet } from '../ui';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';

/**
 * A rejection, decided in a sheet: what will happen, an optional reason for
 * the API's review note, and the action with a way back.
 */
export function ReasonSheet({
    visible,
    onClose,
    title,
    message,
    confirmLabel,
    loading,
    onConfirm,
}: {
    visible: boolean;
    onClose: () => void;
    title: string;
    message: string;
    confirmLabel: string;
    loading?: boolean;
    onConfirm: (reason: string | undefined) => void;
}) {
    const { t } = useTranslation();
    const styles = useThemedStyles(makeStyles);
    const [reason, setReason] = useState('');

    // Each opening starts empty (state adjusted during render, not in an effect).
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) setReason('');
    }

    return (
        <Sheet visible={visible} onClose={onClose} title={title}>
            <View style={styles.body}>
                <Text style={styles.text}>{message}</Text>
                <Input
                    label={t('admin.reasonLabel')}
                    hint={t('admin.reasonHint')}
                    value={reason}
                    onChangeText={setReason}
                    autoCapitalize="sentences"
                    multiline
                    maxLength={500}
                />
                <View style={styles.actions}>
                    <Button
                        title={confirmLabel}
                        variant="danger"
                        loading={loading}
                        onPress={() => onConfirm(reason.trim() || undefined)}
                    />
                    <Button title={t('common.back')} variant="ghost" size="medium" onPress={onClose} />
                </View>
            </View>
        </Sheet>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        body: { gap: spacing.sm, paddingBottom: spacing.lg },
        text: { ...textStyles.paragraphMedium, color: c.textPrimary, marginBottom: spacing.md },
        actions: { gap: spacing.sm },
    });
