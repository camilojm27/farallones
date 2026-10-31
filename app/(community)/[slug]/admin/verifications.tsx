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
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useCommunity } from '../../../../hooks/useCommunity';
import {
    usePendingVerifications,
    useReviewVerification,
} from '../../../../hooks/useCommunityAdmin';
import { docTypeLabel } from '../../../../utils/labels';
import type { PendingVerification, PendingVerificationDoc } from '../../../../types';
import { useThemedStyles } from '../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../theme';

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
                    <Ionicons name="lock-closed-outline" size={40} color={c.textSecondary} />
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
                    <Ionicons name="checkmark-done-outline" size={36} color={c.textSecondary} />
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
                <TouchableOpacity
                    style={[styles.actionButton, styles.rejectButton]}
                    onPress={onReject}
                    disabled={loading}
                >
                    <Text style={styles.rejectButtonText}>{t('verifications.reject')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.actionButton, styles.approveButton]}
                    onPress={() => onApprove(selectedDocIds)}
                    disabled={loading}
                >
                    <Text style={styles.approveButtonText}>{t('verifications.approve')}</Text>
                </TouchableOpacity>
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
            <Ionicons
                name={
                    alreadyVerified
                        ? 'checkmark-circle'
                        : checked
                          ? 'checkbox'
                          : 'square-outline'
                }
                size={20}
                color={alreadyVerified ? c.success : checked ? c.brand : c.textSecondary}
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
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    return (
        <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={onBack} accessibilityLabel={t('common.back')}>
                <Ionicons name="arrow-back" size={22} color={c.brand} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('verifications.title')}</Text>
            <View style={styles.headerSpacer} />
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
    gateText: { fontSize: 15, color: c.textSecondary, textAlign: 'center', lineHeight: 21 },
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
    headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: 'bold', color: c.textPrimary },
    content: { padding: 16, paddingBottom: 60 },
    intro: { fontSize: 14, color: c.textSecondary, lineHeight: 20, marginBottom: 16 },
    card: {
        backgroundColor: c.surface,
        borderRadius: 14,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: c.border,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: c.brandSubtleStrong,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { color: c.brand, fontWeight: '700', fontSize: 16 },
    cardName: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
    cardMeta: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
    section: { marginTop: 14 },
    sectionLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: c.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
    },
    dataRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 6,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
    },
    dataKey: { fontSize: 13, color: c.textSecondary, flexShrink: 0 },
    dataValue: { fontSize: 13, color: c.textPrimary, fontWeight: '600', flex: 1, textAlign: 'right' },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
    docTitle: { fontSize: 14, color: c.textPrimary, fontWeight: '600' },
    docMeta: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    actionRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
    actionButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 11,
        borderRadius: 10,
    },
    approveButton: { backgroundColor: c.brand },
    approveButtonText: { color: c.onBrand, fontWeight: '700', fontSize: 14 },
    rejectButton: { backgroundColor: c.dangerSubtle },
    rejectButtonText: { color: c.dangerText, fontWeight: '700', fontSize: 14 },
});
