import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../../../../../components/ui/Icon';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useCommunity } from '../../../../../../hooks/useCommunity';
import {
    usePendingVerifications,
    useReviewVerification,
} from '../../../../../../hooks/useCommunityAdmin';
import { docTypeLabel } from '../../../../../../utils/labels';
import type { PendingVerification, PendingVerificationDoc } from '../../../../../../types';
import { useThemedStyles } from '../../../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../../../theme';
import { Button, ScreenHeader } from '../../../../../../components/ui';
import { textStyles } from '../../../../../../constants/typography';
import { spacing } from '../../../../../../constants/spacing';
import { radii } from '../../../../../../constants/radii';

function prettyFieldKey(key: string): string {
    return key
        .replace(/^profile\.fields\./, '')
        .replace(/\.label$/, '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function fullName(v: PendingVerification, t: TFunction): string {
    const u = v.membership.user;
    if (!u) return t('verifications.userFallback', { id: v.membership.user_id });
    const name = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim();
    return name || u.username || u.email;
}

export default function VerificationsScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const { t } = useTranslation();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const communityQuery = useCommunity(slug);
    const community = communityQuery.data;
    const queue = usePendingVerifications(slug);
    const review = useReviewVerification(slug ?? '');

    const items = queue.data ?? [];
    const canVerify = !!community?.viewer?.can_verify_members;

    if (communityQuery.isLoading || queue.isLoading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <Header onBack={() => router.back()} />
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={c.brand} />
                </View>
            </SafeAreaView>
        );
    }

    if (!canVerify) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <Header onBack={() => router.back()} />
                <View style={styles.centered}>
                    <Icon name="lock-closed-outline" size={40} color={c.textSecondary} />
                    <Text style={styles.gateText}>{t('verifications.gateNoPermission')}</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Header onBack={() => router.back()} />
            {items.length === 0 ? (
                <View style={styles.centered}>
                    <Icon name="checkmark-done-outline" size={36} color={c.textSecondary} />
                    <Text style={styles.gateText}>{t('verifications.empty')}</Text>
                </View>
            ) : (
                <ScrollView contentContainerStyle={styles.content}>
                    <Text style={styles.intro}>{t('verifications.intro')}</Text>
                    {items.map((item) => (
                        <VerificationCard
                            key={item.membership.id}
                            item={item}
                            loading={review.isPending}
                            onApprove={(docIds) =>
                                review.mutate(
                                    {
                                        userId: item.membership.user_id,
                                        action: 'approve',
                                        payload: docIds.length ? { verified_document_ids: docIds } : {},
                                    },
                                    {
                                        onError: (err: any) =>
                                            Alert.alert(
                                                t('verifications.approveError'),
                                                err?.response?.data?.message ?? t('verifications.tryAgain'),
                                            ),
                                    },
                                )
                            }
                            onReject={() =>
                                Alert.alert(
                                    t('verifications.rejectTitle'),
                                    t('verifications.rejectMessage', { name: fullName(item, t) }),
                                    [
                                        { text: t('common.cancel'), style: 'cancel' },
                                        {
                                            text: t('verifications.rejectConfirm'),
                                            style: 'destructive',
                                            onPress: () =>
                                                review.mutate({
                                                    userId: item.membership.user_id,
                                                    action: 'reject',
                                                }),
                                        },
                                    ],
                                )
                            }
                        />
                    ))}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

function VerificationCard({
    item,
    loading,
    onApprove,
    onReject,
}: {
    item: PendingVerification;
    loading: boolean;
    onApprove: (docIds: number[]) => void;
    onReject: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const { global, identity_documents: docs } = item.org_verified_data;
    const [checkedDocs, setCheckedDocs] = useState<Record<number, boolean>>({});

    const toggleDoc = (id: number) =>
        setCheckedDocs((prev) => ({ ...prev, [id]: !prev[id] }));

    const selectedDocIds = docs.filter((d) => checkedDocs[d.id]).map((d) => d.id);

    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                        {fullName(item, t).charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.cardName}>{fullName(item, t)}</Text>
                    {item.membership.user?.email ? (
                        <Text style={styles.cardMeta}>{item.membership.user.email}</Text>
                    ) : null}
                </View>
            </View>

            {global.length > 0 ? (
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>{t('verifications.dataProvided')}</Text>
                    {global.map((row) => (
                        <View key={row.field_key} style={styles.dataRow}>
                            <Text style={styles.dataKey}>{prettyFieldKey(row.field_key)}</Text>
                            <Text style={styles.dataValue}>{String(row.value ?? '—')}</Text>
                        </View>
                    ))}
                </View>
            ) : null}

            {docs.length > 0 ? (
                <View style={styles.section}>
                    <Text style={styles.sectionLabel}>{t('verifications.docsSection')}</Text>
                    {docs.map((doc) => (
                        <DocRow
                            key={doc.id}
                            doc={doc}
                            checked={!!checkedDocs[doc.id]}
                            onToggle={() => toggleDoc(doc.id)}
                        />
                    ))}
                </View>
            ) : null}

            {global.length === 0 && docs.length === 0 ? (
                <Text style={styles.cardMeta}>{t('verifications.noData')}</Text>
            ) : null}

            <View style={styles.actionRow}>
                <Button
                    title={t('verifications.reject')}
                    variant="secondary"
                    size="small"
                    style={styles.actionButton}
                    onPress={onReject}
                    disabled={loading}
                />
                <Button
                    title={t('verifications.approve')}
                    size="small"
                    style={styles.actionButton}
                    onPress={() => onApprove(selectedDocIds)}
                    disabled={loading}
                />
            </View>
        </View>
    );
}

function DocRow({
    doc,
    checked,
    onToggle,
}: {
    doc: PendingVerificationDoc;
    checked: boolean;
    onToggle: () => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const typeLabel = docTypeLabel(doc.document_type);
    const alreadyVerified = !!doc.verified_at;
    return (
        <TouchableOpacity
            style={styles.docRow}
            onPress={onToggle}
            disabled={alreadyVerified}
            activeOpacity={0.7}
        >
            <Icon
                name={
                    alreadyVerified
                        ? 'checkmark-circle'
                        : checked
                          ? 'checkbox'
                          : 'square-outline'
                }
                size={22}
                color={alreadyVerified ? c.successText : checked ? c.brand : c.borderStrong}
            />
            <View style={{ flex: 1 }}>
                <Text style={styles.docTitle}>
                    {typeLabel} · {doc.document_number}
                </Text>
                <Text style={styles.docMeta}>
                    {doc.country_code}
                    {alreadyVerified ? ` · ${t('verifications.alreadyVerified')}` : ''}
                </Text>
            </View>
        </TouchableOpacity>
    );
}

function Header({ onBack }: { onBack: () => void }) {
    const { t } = useTranslation();
    return <ScreenHeader back={onBack} title={t('verifications.title')} size="compact" />;
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.xl, gap: spacing.md },
    gateText: { ...textStyles.paragraphMedium, color: c.textSecondary, textAlign: 'center' },
    content: { paddingHorizontal: spacing.screen, paddingBottom: spacing['4xl'] },
    intro: { ...textStyles.paragraphMedium, color: c.textSecondary, marginBottom: spacing.sm },
    card: {
        paddingVertical: spacing.lg,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: radii.pill,
        backgroundColor: c.brandSubtleStrong,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { ...textStyles.labelLarge, color: c.brandStrong },
    cardName: { ...textStyles.labelMedium, color: c.textPrimary },
    cardMeta: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: 2 },
    section: {
        marginTop: spacing.lg,
        backgroundColor: c.surfaceMuted,
        borderRadius: radii.md,
        padding: spacing.md,
    },
    sectionLabel: {
        ...textStyles.labelSmall,
        color: c.textPrimary,
        marginBottom: spacing.sm,
    },
    dataRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: spacing.md,
        paddingVertical: spacing.sm,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    dataKey: { ...textStyles.paragraphSmall, color: c.textSecondary, flexShrink: 0 },
    dataValue: { ...textStyles.labelSmall, color: c.textPrimary, flex: 1, textAlign: 'right' },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 48 },
    docTitle: { ...textStyles.labelSmall, color: c.textPrimary },
    docMeta: { ...textStyles.paragraphXSmall, color: c.textSecondary, marginTop: 2 },
    actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
    actionButton: { flex: 1 },
});
