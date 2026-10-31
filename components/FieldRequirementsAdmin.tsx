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
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import { Sheet } from './ui';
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
    if (!key) return i18n.t('fieldReq.fieldFallback');
    return key
        .replace(/^profile\.fields\./, '')
        .replace(/\.label$/, '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function FieldRequirementsAdmin({ scope, slug, title, subtitle }: Props) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const router = useRouter();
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
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()} accessibilityLabel={t('common.back')}>
                    <Ionicons name="arrow-back" size={22} color={c.brand} />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>
                    {title}
                </Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.subtitle}>{subtitle}</Text>

                {requirementsQuery.isLoading ? (
                    <ActivityIndicator color={c.brand} style={{ marginTop: 24 }} />
                ) : requirements.length === 0 ? (
                    <View style={styles.empty}>
                        <Ionicons name="list-outline" size={28} color={c.textSecondary} />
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
                                    <TouchableOpacity onPress={() => handleMove(index, -1)} disabled={index === 0} hitSlop={6}>
                                        <Ionicons
                                            name="chevron-up"
                                            size={20}
                                            color={index === 0 ? c.border : c.textSecondary}
                                        />
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={() => handleMove(index, 1)}
                                        disabled={index === requirements.length - 1}
                                        hitSlop={6}
                                    >
                                        <Ionicons
                                            name="chevron-down"
                                            size={20}
                                            color={index === requirements.length - 1 ? c.border : c.textSecondary}
                                        />
                                    </TouchableOpacity>
                                    <TouchableOpacity onPress={() => handleDelete(requirement)} hitSlop={6}>
                                        <Ionicons name="trash-outline" size={18} color={c.dangerText} />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.requiredRow}>
                                <Text style={styles.requiredLabel}>{t('fieldReq.required')}</Text>
                                <Switch
                                    value={requirement.is_required}
                                    onValueChange={(v) => handleToggleRequired(requirement, v)}
                                    trackColor={{ true: c.brand, false: c.border }}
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
                                            size={18}
                                            color={selected ? c.brand : c.textSecondary}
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

                <TouchableOpacity style={styles.addButton} onPress={() => setAddOpen(true)} activeOpacity={0.85}>
                    <Ionicons name="add" size={20} color={c.onBrand} />
                    <Text style={styles.addButtonText}>{t('fieldReq.addField')}</Text>
                </TouchableOpacity>

                {/* Preview */}
                <View style={styles.previewCard}>
                    <View style={styles.previewHeader}>
                        <Ionicons name="eye-outline" size={18} color={c.brand} />
                        <Text style={styles.previewTitle}>{t('fieldReq.preview')}</Text>
                    </View>
                    <Text style={styles.previewSubtitle}>{t('fieldReq.previewSubtitle')}</Text>
                    {requiredForPreview.length === 0 ? (
                        <Text style={styles.previewEmpty}>{t('fieldReq.noRequired')}</Text>
                    ) : (
                        requiredForPreview.map((r) => (
                            <View key={r.id} style={styles.previewRow}>
                                <Ionicons name="ellipse" size={6} color={c.brand} />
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
                                        <Ionicons name="lock-closed-outline" size={11} color={c.brand} />
                                        <Text style={styles.piiText}>{t('fieldReq.private')}</Text>
                                    </View>
                                ) : null}
                                <Ionicons name="add-circle" size={22} color={c.brand} />
                            </TouchableOpacity>
                        ))
                    )}

                    <Text style={styles.sheetSection}>{t('fieldReq.customFieldSection')}</Text>
                    <View style={styles.soonRow}>
                        <Ionicons name="construct-outline" size={16} color={c.textSecondary} />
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: c.brandSubtleStrong,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerSpacer: { width: 40 },
    headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: 'bold', color: c.textPrimary },
    content: { paddingHorizontal: 16, paddingBottom: 60 },
    subtitle: { fontSize: 14, color: c.textSecondary, lineHeight: 20, marginBottom: 16 },
    empty: { alignItems: 'center', paddingVertical: 32, gap: 10 },
    emptyText: { color: c.textSecondary, fontSize: 14 },
    reqCard: {
        backgroundColor: c.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: c.border,
    },
    reqHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    reqTitleWrap: { flex: 1 },
    reqTitle: { fontSize: 16, fontWeight: '700', color: c.textPrimary },
    reqType: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    reqActions: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    requiredRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 12,
        marginBottom: 6,
    },
    requiredLabel: { fontSize: 15, fontWeight: '600', color: c.textPrimary },
    verifLabel: { fontSize: 13, fontWeight: '700', color: c.textPrimary, marginTop: 8, marginBottom: 6 },
    verifOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 8,
        paddingHorizontal: 8,
        borderRadius: 10,
    },
    verifOptionSelected: { backgroundColor: c.brandSubtle },
    verifOptionDisabled: { opacity: 0.45 },
    verifTextWrap: { flex: 1 },
    verifText: { fontSize: 14, fontWeight: '600', color: c.textPrimary },
    verifHint: { fontSize: 12, color: c.textSecondary },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: c.brand,
        paddingVertical: 15,
        borderRadius: 14,
        marginTop: 6,
    },
    addButtonText: { color: c.onBrand, fontWeight: '700', fontSize: 15 },
    previewCard: {
        backgroundColor: c.surface,
        borderRadius: 16,
        padding: 16,
        marginTop: 20,
        borderWidth: 1,
        borderColor: c.border,
    },
    previewHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
    previewTitle: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
    previewSubtitle: { fontSize: 12, color: c.textSecondary, lineHeight: 17, marginBottom: 12 },
    previewEmpty: { fontSize: 13, color: c.textSecondary },
    previewRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 },
    previewField: { flex: 1, fontSize: 14, color: c.textPrimary },
    verifBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: c.brandSubtleStrong,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
    },
    verifBadgeText: { fontSize: 11, color: c.brand, fontWeight: '600' },
    sheetBody: { paddingHorizontal: 20, paddingTop: 12 },
    sheetSection: { fontSize: 13, fontWeight: '700', color: c.textPrimary, marginTop: 12, marginBottom: 8 },
    sheetEmpty: { fontSize: 13, color: c.textSecondary, paddingVertical: 8 },
    catalogRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
    },
    catalogTextWrap: { flex: 1 },
    catalogLabel: { fontSize: 15, fontWeight: '600', color: c.textPrimary },
    catalogMeta: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    piiBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: c.brandSubtleStrong,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 999,
    },
    piiText: { fontSize: 10, color: c.brand, fontWeight: '600' },
    soonRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
    soonText: { flex: 1, fontSize: 13, color: c.textSecondary },
});
