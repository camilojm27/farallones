import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import { Button, IconButton, ScreenHeader, Sheet } from './ui';
import { textStyles } from '../constants/typography';
import { spacing } from '../constants/spacing';
import { radii } from '../constants/radii';
import {
    useFieldRequirements,
    useProfileFieldCatalog,
    useAddFieldRequirement,
    useUpdateFieldRequirement,
    useDeleteFieldRequirement,
} from '../hooks/useFieldRequirements';
import type {
    FieldRequirement,
    FieldRequirementScope,
    FieldVerificationLevel,
    ProfileFieldDefinition,
} from '../types';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { useTheme } from '../hooks/useTheme';
import type { ThemeTokens } from '../theme';
import { fieldLabel } from '../utils/labels';

interface Props {
    scope: FieldRequirementScope;
    slug: string;
    title: string;
    subtitle: string;
}

const VERIFICATION_LEVELS: {
    value: FieldVerificationLevel;
    labelKey: string;
    hintKey: string;
    disabled?: boolean;
}[] = [
    { value: 'self_declared', labelKey: 'fieldReq.selfDeclared', hintKey: 'fieldReq.selfDeclaredHint' },
    { value: 'org_verified', labelKey: 'fieldReq.orgVerified', hintKey: 'fieldReq.orgVerifiedHint' },
    {
        value: 'system_verified',
        labelKey: 'fieldReq.systemVerified',
        hintKey: 'fieldReq.systemVerifiedHint',
        disabled: true,
    },
];

export function humanizeFieldLabel(key: string | null | undefined): string {
    if (!key) {
        return i18n.t('fieldReq.fieldFallback');
    }

    return fieldLabel(key);
}

export default function FieldRequirementsAdmin({ scope, slug, title, subtitle }: Props) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const requirementsQuery = useFieldRequirements(scope, slug);
    const catalogQuery = useProfileFieldCatalog();
    const addRequirement = useAddFieldRequirement(scope, slug);
    const updateRequirement = useUpdateFieldRequirement(scope, slug);
    const deleteRequirement = useDeleteFieldRequirement(scope, slug);

    const [addOpen, setAddOpen] = useState(false);

    const requirements = useMemo(
        () => [...(requirementsQuery.data ?? [])].sort((a, b) => a.display_order - b.display_order),
        [requirementsQuery.data],
    );
    const catalog = useMemo(() => catalogQuery.data ?? [], [catalogQuery.data]);

    // Catalog entries not already required (only globals can be added for now).
    const availableFields = useMemo(() => {
        const used = new Set(requirements.map((r) => r.field_key).filter(Boolean));
        return catalog.filter((def) => !used.has(def.field_key));
    }, [catalog, requirements]);

    const labelFor = (requirement: FieldRequirement): string => {
        if (requirement.field_key) {
            const def = catalog.find((d) => d.field_key === requirement.field_key);
            return humanizeFieldLabel(def?.i18n_label_key ?? requirement.field_key);
        }
        return t('fieldReq.customField', { id: requirement.custom_field_id });
    };

    const handleAdd = async (def: ProfileFieldDefinition) => {
        const nextOrder = requirements.reduce((max, r) => Math.max(max, r.display_order), -1) + 1;
        try {
            await addRequirement.mutateAsync({
                field_key: def.field_key,
                is_required: true,
                verification_level: 'self_declared',
                display_order: nextOrder,
            });
            setAddOpen(false);
        } catch (error: any) {
            Alert.alert(t('fieldReq.addError'), error?.response?.data?.message ?? t('fieldReq.tryAgain'));
        }
    };

    const handleToggleRequired = (requirement: FieldRequirement, value: boolean) => {
        updateRequirement.mutate({ id: requirement.id, is_required: value });
    };

    const handleVerification = (requirement: FieldRequirement, level: FieldVerificationLevel) => {
        if (level === requirement.verification_level) return;
        updateRequirement.mutate({ id: requirement.id, verification_level: level });
    };

    const handleMove = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= requirements.length) return;
        const a = requirements[index];
        const b = requirements[target];
        // Swap display_order between the two neighbours.
        updateRequirement.mutate({ id: a.id, display_order: b.display_order });
        updateRequirement.mutate({ id: b.id, display_order: a.display_order });
    };

    const handleDelete = (requirement: FieldRequirement) => {
        Alert.alert(t('fieldReq.removeTitle'), t('fieldReq.removeMessage', { label: labelFor(requirement) }), [
            { text: t('common.cancel'), style: 'cancel' },
            {
                text: t('fieldReq.remove'),
                style: 'destructive',
                onPress: () => deleteRequirement.mutate(requirement.id),
            },
        ]);
    };

    const requiredForPreview = requirements.filter((r) => r.is_required);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader back title={title} subtitle={subtitle} size="compact" />

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {requirementsQuery.isLoading ? (
                    <ActivityIndicator color={c.brand} style={{ marginTop: 24 }} />
                ) : requirements.length === 0 ? (
                    <View style={styles.empty}>
                        <Ionicons name="list-outline" size={28} color={c.textPrimary} />
                        <Text style={styles.emptyText}>{t('fieldReq.empty')}</Text>
                    </View>
                ) : (
                    requirements.map((requirement, index) => (
                        <View key={requirement.id} style={styles.reqCard}>
                            <View style={styles.reqHeader}>
                                <View style={styles.reqTitleWrap}>
                                    <Text style={styles.reqTitle}>{labelFor(requirement)}</Text>
                                    <Text style={styles.reqType}>
                                        {requirement.type === 'global' ? t('fieldReq.catalog') : t('fieldReq.custom')}
                                    </Text>
                                </View>
                                <View style={styles.reqActions}>
                                    <IconButton
                                        icon="chevron-up"
                                        size={36}
                                        accessibilityLabel={t('fieldReq.moveUp')}
                                        onPress={() => handleMove(index, -1)}
                                        disabled={index === 0}
                                    />
                                    <IconButton
                                        icon="chevron-down"
                                        size={36}
                                        accessibilityLabel={t('fieldReq.moveDown')}
                                        onPress={() => handleMove(index, 1)}
                                        disabled={index === requirements.length - 1}
                                    />
                                    <IconButton
                                        icon="trash-outline"
                                        size={36}
                                        accessibilityLabel={t('fieldReq.remove')}
                                        onPress={() => handleDelete(requirement)}
                                    />
                                </View>
                            </View>

                            <View style={styles.requiredRow}>
                                <Text style={styles.requiredLabel}>{t('fieldReq.required')}</Text>
                                <Switch
                                    value={requirement.is_required}
                                    onValueChange={(v) => handleToggleRequired(requirement, v)}
                                    trackColor={{ true: c.brand, false: c.borderStrong }}
                                    thumbColor={c.surface}
                                />
                            </View>

                            <Text style={styles.verifLabel}>{t('fieldReq.verificationLevel')}</Text>
                            {VERIFICATION_LEVELS.map((level) => {
                                const selected = requirement.verification_level === level.value;
                                return (
                                    <TouchableOpacity
                                        key={level.value}
                                        style={[
                                            styles.verifOption,
                                            selected && styles.verifOptionSelected,
                                            level.disabled && styles.verifOptionDisabled,
                                        ]}
                                        disabled={level.disabled}
                                        onPress={() => handleVerification(requirement, level.value)}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons
                                            name={selected ? 'radio-button-on' : 'radio-button-off'}
                                            size={22}
                                            color={selected ? c.brand : c.borderStrong}
                                        />
                                        <View style={styles.verifTextWrap}>
                                            <Text style={styles.verifText}>{t(level.labelKey)}</Text>
                                            <Text style={styles.verifHint}>{t(level.hintKey)}</Text>
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    ))
                )}

                <Button
                    title={t('fieldReq.addField')}
                    icon="add"
                    variant="secondary"
                    onPress={() => setAddOpen(true)}
                    style={styles.addButton}
                />

                {/* Preview */}
                <View style={styles.previewCard}>
                    <View style={styles.previewHeader}>
                        <Ionicons name="eye-outline" size={20} color={c.textPrimary} />
                        <Text style={styles.previewTitle}>{t('fieldReq.preview')}</Text>
                    </View>
                    <Text style={styles.previewSubtitle}>{t('fieldReq.previewSubtitle')}</Text>
                    {requiredForPreview.length === 0 ? (
                        <Text style={styles.previewEmpty}>{t('fieldReq.noRequired')}</Text>
                    ) : (
                        requiredForPreview.map((r) => (
                            <View key={r.id} style={styles.previewRow}>
                                <Ionicons name="ellipse" size={6} color={c.textPrimary} />
                                <Text style={styles.previewField}>{labelFor(r)}</Text>
                                {r.verification_level === 'org_verified' ? (
                                    <View style={styles.verifBadge}>
                                        <Ionicons name="shield-checkmark" size={11} color={c.brand} />
                                        <Text style={styles.verifBadgeText}>{t('fieldReq.verified')}</Text>
                                    </View>
                                ) : null}
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>

            {/* Add sheet */}
            <Sheet visible={addOpen} onClose={() => setAddOpen(false)} title={t('fieldReq.addField')}>
                <View style={styles.sheetBody}>
                    <Text style={styles.sheetSection}>{t('fieldReq.fromCatalog')}</Text>
                    {availableFields.length === 0 ? (
                        <Text style={styles.sheetEmpty}>{t('fieldReq.allAdded')}</Text>
                    ) : (
                        availableFields.map((def) => (
                            <TouchableOpacity
                                key={def.field_key}
                                style={styles.catalogRow}
                                onPress={() => handleAdd(def)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.catalogTextWrap}>
                                    <Text style={styles.catalogLabel}>{humanizeFieldLabel(def.i18n_label_key)}</Text>
                                    <Text style={styles.catalogMeta}>{def.data_type}</Text>
                                </View>
                                {def.is_pii ? (
                                    <View style={styles.piiBadge}>
                                        <Ionicons name="lock-closed" size={11} color={c.textSecondary} />
                                        <Text style={styles.piiText}>{t('fieldReq.private')}</Text>
                                    </View>
                                ) : null}
                                <Ionicons name="add-circle" size={22} color={c.brand} />
                            </TouchableOpacity>
                        ))
                    )}

                    <Text style={styles.sheetSection}>{t('fieldReq.customFieldSection')}</Text>
                    <View style={styles.soonRow}>
                        <Ionicons name="construct-outline" size={18} color={c.textPrimary} />
                        <Text style={styles.soonText}>{t('fieldReq.customSoon')}</Text>
                    </View>
                </View>
            </Sheet>
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: spacing.screen, paddingBottom: spacing['4xl'] },
    empty: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radii.md,
        backgroundColor: c.surfaceMuted,
    },
    emptyText: { ...textStyles.paragraphSmall, color: c.textPrimary, flex: 1 },
    reqCard: {
        paddingVertical: spacing.lg,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    reqHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    reqTitleWrap: { flex: 1 },
    reqTitle: { ...textStyles.labelLarge, color: c.textPrimary },
    reqType: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: 2 },
    reqActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    requiredRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        minHeight: 56,
    },
    requiredLabel: { ...textStyles.labelMedium, color: c.textPrimary },
    verifLabel: { ...textStyles.labelSmall, color: c.textPrimary, marginBottom: spacing.sm },
    verifOption: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radii.md,
        borderWidth: 2,
        borderColor: c.surfaceMuted,
        backgroundColor: c.surfaceMuted,
        marginBottom: spacing.sm,
    },
    verifOptionSelected: { borderColor: c.brand, backgroundColor: c.surface },
    verifOptionDisabled: { opacity: 0.45 },
    verifTextWrap: { flex: 1 },
    verifText: { ...textStyles.labelMedium, color: c.textPrimary },
    verifHint: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: 2 },
    addButton: { marginTop: spacing.xl },
    previewCard: {
        marginTop: spacing.xl,
        backgroundColor: c.surfaceMuted,
        borderRadius: radii.md,
        padding: spacing.lg,
    },
    previewHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
    previewTitle: { ...textStyles.labelLarge, color: c.textPrimary },
    previewSubtitle: { ...textStyles.paragraphSmall, color: c.textSecondary, marginBottom: spacing.md },
    previewEmpty: { ...textStyles.paragraphSmall, color: c.textMuted },
    previewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
    previewField: { ...textStyles.paragraphMedium, color: c.textPrimary, flex: 1 },
    verifBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        backgroundColor: c.brandSubtle,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radii.xs,
    },
    verifBadgeText: { ...textStyles.labelXSmall, color: c.brand },
    sheetBody: { paddingBottom: spacing.md },
    sheetSection: {
        ...textStyles.labelSmall,
        color: c.textPrimary,
        marginTop: spacing.sm,
        marginBottom: spacing.xs,
    },
    sheetEmpty: { ...textStyles.paragraphSmall, color: c.textMuted, paddingVertical: spacing.sm },
    catalogRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        minHeight: 64,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    catalogTextWrap: { flex: 1 },
    catalogLabel: { ...textStyles.labelMedium, color: c.textPrimary },
    catalogMeta: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: 2 },
    piiBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        backgroundColor: c.surfaceMuted,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: radii.xs,
    },
    piiText: { ...textStyles.labelXSmall, color: c.textSecondary },
    soonRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radii.md,
        backgroundColor: c.surfaceMuted,
        marginTop: spacing.sm,
    },
    soonText: { ...textStyles.paragraphSmall, color: c.textPrimary, flex: 1 },
});
