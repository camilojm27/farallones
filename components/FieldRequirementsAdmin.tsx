import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import {
    Button,
    ConfirmSheet,
    EmptyState,
    ListItem,
    ScreenHeader,
    Sheet,
    SkeletonRows,
    useToast,
} from './ui';
import { LoadErrorState } from './LoadErrorState';
import { FieldOptionsSheet, FieldRequirementRow } from './communityAdmin/FieldRequirementRow';
import { apiMessage } from './communityAdmin/format';
import { textStyles } from '../constants/typography';
import { spacing } from '../constants/spacing';
import {
    useFieldRequirements,
    useProfileFieldCatalog,
    useAddFieldRequirement,
    useUpdateFieldRequirement,
    useDeleteFieldRequirement,
} from '../hooks/useFieldRequirements';
import { useTabBarClearance } from '../hooks/useTabBarClearance';
import type {
    FieldRequirement,
    FieldRequirementScope,
    FieldVerificationLevel,
    ProfileFieldDefinition,
} from '../types';
import { useThemedStyles } from '../hooks/useThemedStyles';
import type { ThemeTokens } from '../theme';
import { fieldLabel } from '../utils/labels';

interface Props {
    scope: FieldRequirementScope;
    slug: string;
    title: string;
    /** One sentence with the consequence: who has to give these data and who sees them. */
    subtitle: string;
}

export function humanizeFieldLabel(key: string | null | undefined): string {
    if (!key) {
        return i18n.t('fieldReq.fieldFallback');
    }

    return fieldLabel(key);
}

/**
 * The data a community asks to join, or an outing asks to register: the
 * fields currently asked for, each with its required switch and remove, and
 * the catalog of profile fields to add in a sheet.
 */
export default function FieldRequirementsAdmin({ scope, slug, title, subtitle }: Props) {
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const toast = useToast();
    const tabBarClearance = useTabBarClearance();
    const requirementsQuery = useFieldRequirements(scope, slug);
    const catalogQuery = useProfileFieldCatalog();
    const addRequirement = useAddFieldRequirement(scope, slug);
    const updateRequirement = useUpdateFieldRequirement(scope, slug);
    const deleteRequirement = useDeleteFieldRequirement(scope, slug);

    const [addOpen, setAddOpen] = useState(false);
    const [optionsId, setOptionsId] = useState<number | null>(null);
    const [removing, setRemoving] = useState<FieldRequirement | null>(null);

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

    const fail = (error: unknown, fallback = t('fieldReq.saveError')) => toast.show(apiMessage(error, fallback));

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
            toast.show(t('fieldReq.addedToast', { label: humanizeFieldLabel(def.i18n_label_key) }));
        } catch (error) {
            fail(error, t('fieldReq.addError'));
        }
    };

    const handleToggleRequired = (requirement: FieldRequirement, value: boolean) => {
        updateRequirement.mutate({ id: requirement.id, is_required: value }, { onError: (e) => fail(e) });
    };

    const handleVerification = (requirement: FieldRequirement, level: FieldVerificationLevel) => {
        if (level === requirement.verification_level) return;
        updateRequirement.mutate({ id: requirement.id, verification_level: level }, { onError: (e) => fail(e) });
    };

    const handleMove = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= requirements.length) return;
        const a = requirements[index];
        const b = requirements[target];
        // Swap display_order between the two neighbours.
        updateRequirement.mutate({ id: a.id, display_order: b.display_order }, { onError: (e) => fail(e) });
        updateRequirement.mutate({ id: b.id, display_order: a.display_order }, { onError: (e) => fail(e) });
    };

    const confirmRemove = () => {
        const requirement = removing;
        if (!requirement) return;
        setRemoving(null);
        const label = labelFor(requirement);
        deleteRequirement.mutate(requirement.id, {
            onSuccess: () => toast.show(t('fieldReq.removedToast', { label })),
            onError: (e) => fail(e),
        });
    };

    const optionsIndex = requirements.findIndex((r) => r.id === optionsId);
    const optionsFor = optionsIndex >= 0 ? requirements[optionsIndex] : null;

    let list: React.ReactNode;
    if (requirementsQuery.isLoading) {
        list = <SkeletonRows count={3} leading="none" />;
    } else if (requirementsQuery.isError && !requirementsQuery.data) {
        list = <LoadErrorState onRetry={() => void requirementsQuery.refetch()} />;
    } else if (requirements.length === 0) {
        list = <EmptyState title={t('fieldReq.empty')} message={t('fieldReq.emptyHint')} />;
    } else {
        list = requirements.map((requirement) => (
            <FieldRequirementRow
                key={requirement.id}
                requirement={requirement}
                label={labelFor(requirement)}
                scope={scope}
                onOpen={() => setOptionsId(requirement.id)}
                onToggleRequired={(value) => handleToggleRequired(requirement, value)}
                onRemove={() => setRemoving(requirement)}
            />
        ));
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader back title={title} subtitle={subtitle} size="compact" />

            <ScrollView
                contentContainerStyle={[styles.content, { paddingBottom: tabBarClearance }]}
                showsVerticalScrollIndicator={false}
            >
                <View>{list}</View>
                <Button
                    title={t('fieldReq.addField')}
                    icon="add"
                    onPress={() => setAddOpen(true)}
                    style={styles.addButton}
                />
            </ScrollView>

            <Sheet visible={addOpen} onClose={() => setAddOpen(false)} title={t('fieldReq.addField')}>
                <View style={styles.sheetBody}>
                    {availableFields.length === 0 ? (
                        <Text style={styles.sheetText}>{t('fieldReq.allAdded')}</Text>
                    ) : (
                        availableFields.map((def) => (
                            <ListItem
                                key={def.field_key}
                                leading="add"
                                title={humanizeFieldLabel(def.i18n_label_key)}
                                description={def.is_pii ? t('fieldReq.privateSentence') : undefined}
                                onPress={() => handleAdd(def)}
                                disabled={addRequirement.isPending}
                                trailing={<View />}
                                divider
                            />
                        ))
                    )}
                    <Text style={[styles.sheetText, styles.soon]}>{t('fieldReq.customSoon')}</Text>
                </View>
            </Sheet>

            <FieldOptionsSheet
                requirement={optionsFor}
                label={optionsFor ? labelFor(optionsFor) : ''}
                canMoveUp={optionsIndex > 0}
                canMoveDown={optionsIndex >= 0 && optionsIndex < requirements.length - 1}
                onClose={() => setOptionsId(null)}
                onVerification={(level) => optionsFor && handleVerification(optionsFor, level)}
                onMove={(direction) => handleMove(optionsIndex, direction)}
            />

            <ConfirmSheet
                visible={!!removing}
                onClose={() => setRemoving(null)}
                title={t('fieldReq.removeTitle')}
                message={removing ? t('fieldReq.removeMessage', { label: labelFor(removing) }) : ''}
                confirmLabel={t('fieldReq.remove')}
                confirmVariant="danger"
                onConfirm={confirmRemove}
            />
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: c.background },
        content: { paddingHorizontal: spacing.screen, paddingTop: spacing.sm },
        addButton: { marginTop: spacing.xl },
        sheetBody: { paddingBottom: spacing.lg },
        sheetText: { ...textStyles.paragraphSmall, color: c.textSecondary },
        soon: { marginTop: spacing.lg },
    });
