import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, IconButton } from '../ui';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { radii } from '../../constants/radii';

export const STEP_COUNT = 3;

/** Close on the left, the draft save as a text action on the right. */
export function StepTopBar({
    onClose,
    saveLabel,
    onSave,
    saveDisabled,
}: {
    onClose: () => void;
    saveLabel: string;
    onSave: () => void;
    saveDisabled?: boolean;
}) {
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    return (
        <View style={styles.topBar}>
            <IconButton icon="close" variant="plain" size={48} onPress={onClose} accessibilityLabel={t('eventForm.closeForm')} />
            <Pressable
                onPress={onSave}
                disabled={saveDisabled}
                accessibilityRole="button"
                style={[styles.saveAction, saveDisabled && styles.disabled]}
            >
                <Text style={styles.saveText}>{saveLabel}</Text>
            </Pressable>
        </View>
    );
}

/** Three short bars: the current and completed steps in Alba, the rest empty. */
export function ProgressMarks({ step }: { step: number }) {
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    return (
        <View
            style={styles.marks}
            accessible
            accessibilityRole="image"
            accessibilityLabel={t('eventForm.stepProgress', { current: step, total: STEP_COUNT })}
        >
            {Array.from({ length: STEP_COUNT }, (_, i) => (
                <View key={i} style={[styles.mark, i < step && styles.markDone]} />
            ))}
        </View>
    );
}

/** What comes next, the main button and (after step 1) the way back. */
export function StepFooter({
    hint,
    primaryTitle,
    primaryVariant,
    onPrimary,
    loading,
    disabled,
    onBack,
}: {
    hint: string;
    primaryTitle: string;
    primaryVariant: 'inverse' | 'primary';
    onPrimary: () => void;
    loading?: boolean;
    disabled?: boolean;
    onBack?: () => void;
}) {
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    return (
        <View style={styles.footer}>
            <Text style={styles.hint}>{hint}</Text>
            <Button title={primaryTitle} variant={primaryVariant} onPress={onPrimary} loading={loading} disabled={disabled} />
            {onBack ? <Button title={t('eventForm.stepBack')} variant="ghost" size="medium" onPress={onBack} disabled={disabled} /> : null}
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        topBar: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingLeft: spacing.xs,
            paddingRight: spacing.sm,
        },
        saveAction: { minHeight: 48, paddingHorizontal: spacing.lg, justifyContent: 'center' },
        saveText: { ...textStyles.labelMedium, color: c.brandStrong },
        disabled: { opacity: 0.4 },
        marks: { flexDirection: 'row', gap: 6 },
        mark: { width: 44, height: 10, borderRadius: radii.xs, backgroundColor: c.seatEmpty },
        markDone: { backgroundColor: c.action },
        footer: {
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.md,
            paddingBottom: spacing.lg,
            gap: spacing.sm,
            backgroundColor: c.background,
        },
        hint: { ...textStyles.paragraphXSmall, color: c.textSecondary, textAlign: 'center' },
    });
