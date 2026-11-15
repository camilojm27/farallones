import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { IconButton, ListItem, Sheet } from '../ui';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { useTheme } from '../../hooks/useTheme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import type { FieldRequirement, FieldRequirementScope, FieldVerificationLevel } from '../../types';

export const VERIFICATION_LEVELS: {
    value: FieldVerificationLevel;
    labelKey: string;
    hintKey: string;
    disabled?: boolean;
}[] = [
    { value: 'self_declared', labelKey: 'fieldReq.selfDeclared', hintKey: 'fieldReq.selfDeclaredHint' },
    { value: 'org_verified', labelKey: 'fieldReq.orgVerified', hintKey: 'fieldReq.orgVerifiedHint' },
    { value: 'system_verified', labelKey: 'fieldReq.systemVerified', hintKey: 'fieldReq.systemVerifiedHint', disabled: true },
];

/** "Obligatorio para entrar. Lo revisa un administrador." */
export function requirementSentence(
    requirement: FieldRequirement,
    scope: FieldRequirementScope,
    t: (key: string) => string,
): string {
    const parts = [
        requirement.is_required
            ? t(scope === 'event' ? 'fieldReq.requiredToRegister' : 'fieldReq.requiredToJoin')
            : t('fieldReq.optional'),
    ];
    if (requirement.verification_level === 'org_verified') parts.push(t('fieldReq.checkedByAdmin'));
    if (requirement.type === 'custom') parts.push(t('fieldReq.customSentence'));
    return parts.join(' ');
}

/** One required field: its name and what it means, the required switch and remove. */
export function FieldRequirementRow({
    requirement,
    label,
    scope,
    onOpen,
    onToggleRequired,
    onRemove,
}: {
    requirement: FieldRequirement;
    label: string;
    scope: FieldRequirementScope;
    onOpen: () => void;
    onToggleRequired: (value: boolean) => void;
    onRemove: () => void;
}) {
    const { tokens: c } = useTheme();
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const sentence = requirementSentence(requirement, scope, t);

    return (
        <View style={styles.row}>
            <Pressable
                onPress={onOpen}
                style={({ pressed }) => [styles.text, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={`${label}. ${sentence}`}
                accessibilityHint={t('fieldReq.optionsHint')}
            >
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.sentence}>{sentence}</Text>
            </Pressable>
            <Switch
                value={requirement.is_required}
                onValueChange={onToggleRequired}
                trackColor={{ true: c.brand, false: c.borderStrong }}
                thumbColor={c.surface}
                accessibilityLabel={t('fieldReq.requiredA11y', { label })}
            />
            <IconButton
                icon="trash-outline"
                variant="plain"
                size={44}
                accessibilityLabel={t('fieldReq.removeA11y', { label })}
                onPress={onRemove}
            />
        </View>
    );
}

/** How a field is checked and where it sits in the form. */
export function FieldOptionsSheet({
    requirement,
    label,
    canMoveUp,
    canMoveDown,
    onClose,
    onVerification,
    onMove,
}: {
    requirement: FieldRequirement | null;
    label: string;
    canMoveUp: boolean;
    canMoveDown: boolean;
    onClose: () => void;
    onVerification: (level: FieldVerificationLevel) => void;
    onMove: (direction: -1 | 1) => void;
}) {
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    return (
        <Sheet visible={!!requirement} onClose={onClose} title={label || undefined}>
            {requirement ? (
                <View style={styles.sheetBody}>
                    <Text style={styles.sheetSection}>{t('fieldReq.verificationLevel')}</Text>
                    {VERIFICATION_LEVELS.map((level) => {
                        const selected = requirement.verification_level === level.value;
                        return (
                            <ListItem
                                key={level.value}
                                leading={selected ? 'radio-button-on' : 'radio-button-off'}
                                title={t(level.labelKey)}
                                description={t(level.hintKey)}
                                disabled={level.disabled}
                                onPress={() => onVerification(level.value)}
                                trailing={<View />}
                                divider
                            />
                        );
                    })}
                    <Text style={[styles.sheetSection, styles.sheetSectionGap]}>{t('fieldReq.orderSection')}</Text>
                    <ListItem
                        leading="chevron-up"
                        title={t('fieldReq.moveUp')}
                        disabled={!canMoveUp}
                        onPress={() => onMove(-1)}
                        trailing={<View />}
                        divider
                    />
                    <ListItem
                        leading="chevron-down"
                        title={t('fieldReq.moveDown')}
                        disabled={!canMoveDown}
                        onPress={() => onMove(1)}
                        trailing={<View />}
                    />
                </View>
            ) : null}
        </Sheet>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        row: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingVertical: spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: c.border,
        },
        text: { flex: 1, gap: 2, minHeight: 44, justifyContent: 'center' },
        pressed: { opacity: 0.7 },
        label: { ...textStyles.labelMedium, color: c.textPrimary },
        sentence: { ...textStyles.paragraphSmall, color: c.textSecondary },
        sheetBody: { paddingBottom: spacing.lg },
        sheetSection: { ...textStyles.labelSmall, color: c.textSecondary },
        sheetSectionGap: { marginTop: spacing.xl },
    });
