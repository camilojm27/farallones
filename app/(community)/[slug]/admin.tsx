import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import i18n from '../../../i18n';
import { Sheet } from '../../../components/ui';
import { useCommunity } from '../../../hooks/useCommunity';
import {
    useJoinRequests,
    useReviewJoinRequest,
    useInvites,
    useCreateInvite,
    useRevokeInvite,
} from '../../../hooks/useCommunityAdmin';
import { roleLabel } from '../../../utils/labels';
import type { Community, CommunityInvite, CommunityRoleKey, CreateInvitePayload, JoinRequest } from '../../../types';
import { useThemedStyles } from '../../../hooks/useThemedStyles';
import { useTheme } from '../../../hooks/useTheme';
import type { ThemeTokens } from '../../../theme';
import { inviteUrl } from '../../../utils/deepLinks';

type Tab = 'requests' | 'invites' | 'more';

function adminDate(value: string): string {
    return new Date(value).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'es-CO');
}

function canManage(viewer: Community['viewer']): boolean {
    return (
        !!viewer?.can_review_requests ||
        !!viewer?.can_manage_invites ||
        !!viewer?.can_verify_members ||
        !!viewer?.can_manage_members ||
        !!viewer?.can_edit
    );
}

export default function CommunityAdminScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const { t } = useTranslation();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const communityQuery = useCommunity(slug);
    const community = communityQuery.data;

    const [tab, setTab] = useState<Tab>('requests');

    const allowed = canManage(community?.viewer);

    if (communityQuery.isLoading || !community) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={c.brand} />
            </View>
        );
    }

    if (!allowed) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <Header title={t('admin.manage')} onBack={() => router.back()} />
                <View style={styles.centered}>
                    <Ionicons name="lock-closed-outline" size={40} color={c.textSecondary} />
                    <Text style={styles.gateText}>{t('admin.gateNoPermission')}</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Header title={t('admin.manageTitle', { name: community.name })} onBack={() => router.back()} />

            <View style={styles.tabBar}>
                <TabButton label={t('admin.tabRequests')} active={tab === 'requests'} onPress={() => setTab('requests')} />
                <TabButton label={t('admin.tabInvites')} active={tab === 'invites'} onPress={() => setTab('invites')} />
                <TabButton label={t('admin.tabMore')} active={tab === 'more'} onPress={() => setTab('more')} />
            </View>

            {tab === 'requests' && <RequestsTab slug={slug} />}
            {tab === 'invites' && <InvitesTab slug={slug} communityName={community.name} />}
            {tab === 'more' && <MoreTab slug={slug} viewer={community.viewer} />}
        </SafeAreaView>
    );
}

// ---------------------------------------------------------------------------
// Solicitudes
// ---------------------------------------------------------------------------

function RequestsTab({ slug }: { slug: string }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const requestsQuery = useJoinRequests(slug);
    const review = useReviewJoinRequest(slug);
    const requests = (requestsQuery.data ?? []).filter((r) => r.status === 'pending');

    const handleReject = (req: JoinRequest) => {
        Alert.alert(t('admin.rejectRequestTitle'), t('admin.rejectRequestMessage'), [
            { text: t('common.cancel'), style: 'cancel' },
            {
                text: t('admin.reject'),
                style: 'destructive',
                onPress: () => review.mutate({ id: req.id, action: 'reject' }),
            },
        ]);
    };

    if (requestsQuery.isLoading) {
        return <ActivityIndicator color={c.brand} style={{ marginTop: 32 }} />;
    }

    if (requests.length === 0) {
        return (
            <Empty icon="checkmark-done-outline" text={t('admin.noRequests')} />
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.tabContent}>
            {requests.map((req) => (
                <View key={req.id} style={styles.card}>
                    <View style={styles.cardHeaderRow}>
                        <Ionicons name="person-add-outline" size={18} color={c.brand} />
                        <Text style={styles.cardTitle}>{t('verifications.userFallback', { id: req.user_id })}</Text>
                        <Text style={styles.cardDate}>{adminDate(req.created_at)}</Text>
                    </View>
                    {req.message ? <Text style={styles.cardMessage}>“{req.message}”</Text> : null}
                    {Object.keys(req.extra_data ?? {}).length > 0 ? (
                        <Text style={styles.cardMeta}>
                            {t('admin.profileData', { count: Object.keys(req.extra_data).length })}
                        </Text>
                    ) : null}
                    <View style={styles.actionRow}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.rejectButton]}
                            onPress={() => handleReject(req)}
                            disabled={review.isPending}
                        >
                            <Text style={styles.rejectButtonText}>{t('admin.reject')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.approveButton]}
                            onPress={() => review.mutate({ id: req.id, action: 'approve' })}
                            disabled={review.isPending}
                        >
                            <Text style={styles.approveButtonText}>{t('admin.approve')}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ))}
        </ScrollView>
    );
}

// ---------------------------------------------------------------------------
// Invitaciones
// ---------------------------------------------------------------------------

function InvitesTab({ slug, communityName }: { slug: string; communityName: string }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const invitesQuery = useInvites(slug);
    const revoke = useRevokeInvite(slug);
    const [createOpen, setCreateOpen] = useState(false);
    const invites = invitesQuery.data ?? [];

    const shareInvite = async (invite: CommunityInvite) => {
        await Share.share({
            message: t('admin.shareMessage', { name: communityName, url: inviteUrl(invite.code), code: invite.code }),
        });
    };

    const handleRevoke = (invite: CommunityInvite) => {
        Alert.alert(t('admin.revokeTitle'), t('admin.revokeMessage'), [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('admin.revoke'), style: 'destructive', onPress: () => revoke.mutate(invite.id) },
        ]);
    };

    return (
        <View style={styles.flex}>
            {invitesQuery.isLoading ? (
                <ActivityIndicator color={c.brand} style={{ marginTop: 32 }} />
            ) : invites.length === 0 ? (
                <Empty icon="mail-outline" text={t('admin.noInvites')} />
            ) : (
                <ScrollView contentContainerStyle={styles.tabContent}>
                    {invites.map((invite) => (
                        <View key={invite.id} style={styles.card}>
                            <View style={styles.cardHeaderRow}>
                                <Text style={styles.inviteCode}>{invite.code}</Text>
                                <View style={styles.rolePill}>
                                    <Text style={styles.rolePillText}>
                                        {roleLabel(invite.role_on_join)}
                                    </Text>
                                </View>
                            </View>
                            <Text style={styles.cardMeta}>
                                {invite.max_uses
                                    ? t('admin.usesWithMax', { count: invite.uses_count, max: invite.max_uses })
                                    : t('admin.uses', { count: invite.uses_count })}
                                {invite.expires_at
                                    ? t('admin.expiresOn', { date: adminDate(invite.expires_at) })
                                    : t('admin.noExpiry')}
                            </Text>
                            <View style={styles.actionRow}>
                                <TouchableOpacity
                                    style={[styles.actionButton, styles.shareButton]}
                                    onPress={() => shareInvite(invite)}
                                >
                                    <Ionicons name="share-outline" size={16} color={c.brand} />
                                    <Text style={styles.shareButtonText}>{t('admin.share')}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.actionButton, styles.rejectButton]}
                                    onPress={() => handleRevoke(invite)}
                                >
                                    <Text style={styles.rejectButtonText}>{t('admin.revoke')}</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}

            <TouchableOpacity style={styles.fab} onPress={() => setCreateOpen(true)} activeOpacity={0.85}>
                <Ionicons name="add" size={22} color={c.onHighlight} />
                <Text style={styles.fabText}>{t('admin.createInvite')}</Text>
            </TouchableOpacity>

            <CreateInviteSheet visible={createOpen} onClose={() => setCreateOpen(false)} slug={slug} />
        </View>
    );
}

function CreateInviteSheet({ visible, onClose, slug }: { visible: boolean; onClose: () => void; slug: string }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const create = useCreateInvite(slug);
    const [role, setRole] = useState<CommunityRoleKey>('member');
    const [maxUses, setMaxUses] = useState('');
    const [expiresDays, setExpiresDays] = useState<number | null>(null);

    const reset = () => {
        setRole('member');
        setMaxUses('');
        setExpiresDays(null);
    };

    const handleCreate = async () => {
        const payload: CreateInvitePayload = { role_on_join: role };
        if (maxUses.trim()) {
            const n = parseInt(maxUses, 10);
            if (!n || n < 1) {
                Alert.alert(t('admin.invalidUsesTitle'), t('admin.invalidUsesMessage'));
                return;
            }
            payload.max_uses = n;
        }
        if (expiresDays) {
            payload.expires_at = new Date(Date.now() + expiresDays * 86400000).toISOString();
        }
        try {
            await create.mutateAsync(payload);
            reset();
            onClose();
        } catch (err: any) {
            Alert.alert(t('admin.createError'), err?.response?.data?.message ?? t('admin.tryAgain'));
        }
    };

    return (
        <Sheet visible={visible} onClose={onClose} title={t('admin.newInvite')}>
            <View style={styles.sheetBody}>
                <Text style={styles.sheetLabel}>{t('admin.roleOnJoin')}</Text>
                <View style={styles.chipRow}>
                    {(['member', 'moderator', 'admin'] as CommunityRoleKey[]).map((r) => (
                        <TouchableOpacity
                            key={r}
                            style={[styles.chip, role === r && styles.chipActive]}
                            onPress={() => setRole(r)}
                        >
                            <Text style={[styles.chipText, role === r && styles.chipTextActive]}>
                                {roleLabel(r)}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <Text style={styles.sheetLabel}>{t('admin.maxUsesLabel')}</Text>
                <TextInput
                    style={styles.input}
                    value={maxUses}
                    onChangeText={setMaxUses}
                    keyboardType="number-pad"
                    placeholder={t('admin.unlimited')}
                    placeholderTextColor={c.textSecondary}
                />

                <Text style={styles.sheetLabel}>{t('admin.expiresIn')}</Text>
                <View style={styles.chipRow}>
                    {[
                        { label: t('admin.noExpire'), value: null },
                        { label: t('admin.day1'), value: 1 },
                        { label: t('admin.days7'), value: 7 },
                        { label: t('admin.days30'), value: 30 },
                    ].map((opt) => (
                        <TouchableOpacity
                            key={opt.label}
                            style={[styles.chip, expiresDays === opt.value && styles.chipActive]}
                            onPress={() => setExpiresDays(opt.value)}
                        >
                            <Text style={[styles.chipText, expiresDays === opt.value && styles.chipTextActive]}>
                                {opt.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity
                    style={styles.createButton}
                    onPress={handleCreate}
                    disabled={create.isPending}
                    activeOpacity={0.85}
                >
                    {create.isPending ? (
                        <ActivityIndicator color={c.onBrand} />
                    ) : (
                        <Text style={styles.createButtonText}>{t('admin.createInvite')}</Text>
                    )}
                </TouchableOpacity>
            </View>
        </Sheet>
    );
}

// ---------------------------------------------------------------------------
// Más
// ---------------------------------------------------------------------------

function MoreTab({ slug, viewer }: { slug: string; viewer: Community['viewer'] }) {
  const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const { t } = useTranslation();
    return (
        <ScrollView contentContainerStyle={styles.tabContent}>
            <LinkRow
                icon="people-outline"
                label={t('admin.members')}
                onPress={() => router.push(`/(community)/${slug}/members` as any)}
            />
            {viewer?.can_verify_members ? (
                <LinkRow
                    icon="shield-checkmark-outline"
                    label={t('admin.pendingVerifications')}
                    onPress={() => router.push(`/(community)/${slug}/admin/verifications` as any)}
                />
            ) : null}
            <LinkRow
                icon="options-outline"
                label={t('admin.requiredFields')}
                onPress={() => router.push(`/(community)/${slug}/admin/field-requirements` as any)}
            />
            <View style={styles.soonCard}>
                <Text style={styles.soonTitle}>{t('admin.soonTitle')}</Text>
                <Text style={styles.soonText}>{t('admin.soonText')}</Text>
            </View>
        </ScrollView>
    );
}

function LinkRow({
    icon,
    label,
    onPress,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    return (
        <TouchableOpacity style={styles.linkRow} onPress={onPress} activeOpacity={0.7}>
            <Ionicons name={icon} size={20} color={c.brand} />
            <Text style={styles.linkRowText}>{label}</Text>
            <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
        </TouchableOpacity>
    );
}

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={onBack} accessibilityLabel={i18n.t('common.back')}>
                <Ionicons name="arrow-back" size={22} color={c.brand} />
            </TouchableOpacity>
            <Text style={styles.headerTitle} numberOfLines={1}>
                {title}
            </Text>
            <View style={styles.headerSpacer} />
        </View>
    );
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
    return (
        <TouchableOpacity style={[styles.tab, active && styles.tabActive]} onPress={onPress} activeOpacity={0.8}>
            <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
        </TouchableOpacity>
    );
}

function Empty({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.empty}>
            <Ionicons name={icon} size={32} color={c.textSecondary} />
            <Text style={styles.emptyText}>{text}</Text>
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    flex: { flex: 1 },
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
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: 4,
        paddingVertical: 4,
        backgroundColor: c.brandSubtle,
        borderRadius: 14,
        marginHorizontal: 16,
        marginBottom: 16,
        gap: 4,
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: 'center',
    },
    tabActive: {
        backgroundColor: c.surface,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
    },
    tabText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    tabTextActive: { color: c.brand, fontWeight: '700' },
    tabContent: { padding: 16, paddingBottom: 120 },
    card: {
        backgroundColor: c.surface,
        borderRadius: 14,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: c.border,
    },
    cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    cardTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: c.textPrimary },
    cardDate: { fontSize: 12, color: c.textSecondary },
    cardMessage: { fontSize: 14, color: c.textPrimary, fontStyle: 'italic', marginTop: 8 },
    cardMeta: { fontSize: 13, color: c.textSecondary, marginTop: 6 },
    actionRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 11,
        borderRadius: 10,
    },
    approveButton: { backgroundColor: c.brand },
    approveButtonText: { color: c.onBrand, fontWeight: '700', fontSize: 14 },
    rejectButton: { backgroundColor: c.dangerSubtle },
    rejectButtonText: { color: c.dangerText, fontWeight: '700', fontSize: 14 },
    shareButton: { backgroundColor: c.brandSubtleStrong },
    shareButtonText: { color: c.brand, fontWeight: '700', fontSize: 14 },
    inviteCode: {
        flex: 1,
        fontSize: 18,
        fontWeight: '800',
        color: c.brand,
        letterSpacing: 2,
    },
    rolePill: { backgroundColor: c.brandSubtleStrong, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    rolePillText: { fontSize: 12, color: c.brand, fontWeight: '700' },
    fab: {
        position: 'absolute',
        bottom: 24,
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: c.highlight,
        paddingVertical: 14,
        paddingHorizontal: 22,
        borderRadius: 999,
        shadowColor: c.highlight,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    fabText: { color: c.onHighlight, fontWeight: 'bold', fontSize: 15 },
    sheetBody: { paddingHorizontal: 20, paddingTop: 12 },
    sheetLabel: { fontSize: 13, fontWeight: '700', color: c.textPrimary, marginTop: 14, marginBottom: 8 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        paddingVertical: 9,
        paddingHorizontal: 14,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.surface,
    },
    chipActive: { borderColor: c.brand, backgroundColor: c.brandSubtle },
    chipText: { fontSize: 13, color: c.textSecondary, fontWeight: '600' },
    chipTextActive: { color: c.brand },
    input: {
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 12,
        fontSize: 14,
        color: c.textPrimary,
    },
    createButton: {
        marginTop: 22,
        backgroundColor: c.highlight,
        paddingVertical: 15,
        borderRadius: 14,
        alignItems: 'center',
    },
    createButtonText: { color: c.onHighlight, fontSize: 16, fontWeight: 'bold' },
    linkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 16,
        marginBottom: 12,
    },
    linkRowText: { flex: 1, fontSize: 15, fontWeight: '600', color: c.textPrimary },
    soonCard: { backgroundColor: c.surfaceMuted, borderRadius: 14, padding: 16, marginTop: 4 },
    soonTitle: { fontSize: 13, fontWeight: '700', color: c.textPrimary, marginBottom: 4 },
    soonText: { fontSize: 13, color: c.textSecondary, lineHeight: 19 },
    empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
    emptyText: { fontSize: 14, color: c.textSecondary },
});
