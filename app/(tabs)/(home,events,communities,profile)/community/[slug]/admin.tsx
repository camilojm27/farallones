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
import { Icon, type IconName } from '../../../../../components/ui/Icon';
import { useTranslation } from 'react-i18next';
import i18n from '../../../../../i18n';
import { Badge, Button, ListItem, ScreenHeader, Sheet } from '../../../../../components/ui';
import { textStyles } from '../../../../../constants/typography';
import { spacing } from '../../../../../constants/spacing';
import { radii } from '../../../../../constants/radii';
import { useCommunity, useDeleteCommunity } from '../../../../../hooks/useCommunity';
import {
    useJoinRequests,
    useReviewJoinRequest,
    useInvites,
    useCreateInvite,
    useRevokeInvite,
} from '../../../../../hooks/useCommunityAdmin';
import { roleLabel } from '../../../../../utils/labels';
import type { Community, CommunityInvite, CommunityRoleKey, CreateInvitePayload, JoinRequest } from '../../../../../types';
import { useThemedStyles } from '../../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../../theme';
import { inviteUrl } from '../../../../../utils/deepLinks';
import { ExtraDataList } from '../../../../../components/ExtraDataList';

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
        !!viewer?.can_ban_members ||
        !!viewer?.can_unban_members ||
        !!viewer?.can_remove_members ||
        !!viewer?.can_transfer_ownership ||
        !!viewer?.can_manage_field_requirements ||
        !!viewer?.can_delete ||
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

    // FARA-66 — reviewers land on the requests tab. Derived once the
    // community has loaded (nothing renders before that), so it never flashes.
    const [chosenTab, setTab] = useState<Tab | null>(null);
    const tab: Tab = chosenTab ?? (community?.viewer?.can_review_requests ? 'requests' : 'more');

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
                    <Icon name="lock-closed-outline" size={40} color={c.textPrimary} />
                    <Text style={styles.gateText}>{t('admin.gateNoPermission')}</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Header title={t('admin.manageTitle', { name: community.name })} onBack={() => router.back()} />

            <View style={styles.tabBar}>
                {community.viewer?.can_review_requests && <TabButton label={t('admin.tabRequests')} active={tab === 'requests'} onPress={() => setTab('requests')} />}
                {community.viewer?.can_manage_invites && <TabButton label={t('admin.tabInvites')} active={tab === 'invites'} onPress={() => setTab('invites')} />}
                <TabButton label={t('admin.tabMore')} active={tab === 'more'} onPress={() => setTab('more')} />
            </View>

            {tab === 'requests' && community.viewer?.can_review_requests && <RequestsTab slug={slug} />}
            {tab === 'invites' && community.viewer?.can_manage_invites && <InvitesTab slug={slug} communityName={community.name} canRevoke={!!community.viewer?.can_revoke_invites} />}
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
                        <Icon name="person-add-outline" size={20} color={c.textPrimary} />
                        <Text style={styles.cardTitle}>{t('verifications.userFallback', { id: req.user_id })}</Text>
                        <Text style={styles.cardDate}>{adminDate(req.created_at)}</Text>
                    </View>
                    {req.message ? <Text style={styles.cardMessage}>“{req.message}”</Text> : null}
                    <ExtraDataList data={req.extra_data} style={{ marginTop: spacing.sm }} />
                    <View style={styles.actionRow}>
                        <Button
                            title={t('admin.reject')}
                            variant="secondary"
                            size="small"
                            style={styles.actionButton}
                            onPress={() => handleReject(req)}
                            disabled={review.isPending}
                        />
                        <Button
                            title={t('admin.approve')}
                            size="small"
                            style={styles.actionButton}
                            onPress={() => review.mutate({ id: req.id, action: 'approve' })}
                            disabled={review.isPending}
                        />
                    </View>
                </View>
            ))}
        </ScrollView>
    );
}

// ---------------------------------------------------------------------------
// Invitaciones
// ---------------------------------------------------------------------------

function InvitesTab({ slug, communityName, canRevoke }: { slug: string; communityName: string; canRevoke: boolean }) {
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
                                <Badge label={roleLabel(invite.role_on_join)} variant="info" />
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
                                <Button
                                    title={t('admin.share')}
                                    icon="share-outline"
                                    variant="secondary"
                                    size="small"
                                    style={styles.actionButton}
                                    onPress={() => shareInvite(invite)}
                                />
                                <Button
                                    title={t('admin.revoke')}
                                    disabled={!canRevoke || revoke.isPending}
                                    variant="danger"
                                    size="small"
                                    style={styles.actionButton}
                                    onPress={() => handleRevoke(invite)}
                                />
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}

            <View style={styles.fab}>
                <Button title={t('admin.createInvite')} icon="add" onPress={() => setCreateOpen(true)} />
            </View>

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
                    placeholderTextColor={c.inputPlaceholder}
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

                <Button
                    title={t('admin.createInvite')}
                    onPress={handleCreate}
                    loading={create.isPending}
                    style={styles.createButton}
                />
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
    const remove = useDeleteCommunity(slug);
    const handleDelete = () => Alert.alert(t('community.deleteTitle'), t('community.deleteMessage'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('community.deleteConfirm'), style: 'destructive', onPress: () => remove.mutate(undefined, {
            onSuccess: () => router.dismissTo('/(communities)/communities'),
            onError: (error: any) => Alert.alert(t('community.errorTitle'), error?.response?.data?.message ?? t('community.deleteError')),
        }) },
    ]);
    return (
        <ScrollView contentContainerStyle={styles.tabContent}>
            <LinkRow
                icon="people-outline"
                label={t('admin.members')}
                onPress={() => router.push(`/community/${slug}/members` as any)}
            />
            {viewer?.can_verify_members ? (
                <LinkRow
                    icon="shield-checkmark-outline"
                    label={t('admin.pendingVerifications')}
                    onPress={() => router.push(`/community/${slug}/admin/verifications` as any)}
                />
            ) : null}
            {viewer?.can_manage_field_requirements && <LinkRow
                icon="options-outline"
                label={t('admin.requiredFields')}
                onPress={() => router.push(`/community/${slug}/admin/field-requirements` as any)}
            />}
            {viewer?.can_edit && <LinkRow icon="create-outline" label={t('editCommunity.title')} onPress={() => router.push(`/community/${slug}/edit`)} />}
            {viewer?.can_create_events && <LinkRow icon="calendar-outline" label={t('eventForm.newTitle')} onPress={() => router.push(`/community/${slug}/events/new`)} />}
            {viewer?.can_delete && <Button title={t('community.deleteConfirm')} variant="secondary" icon="trash-outline" onPress={handleDelete} loading={remove.isPending} />}
        </ScrollView>
    );
}

function LinkRow({
    icon,
    label,
    onPress,
}: {
    icon: IconName;
    label: string;
    onPress: () => void;
}) {
    return <ListItem leading={icon} title={label} onPress={onPress} divider />;
}

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

function Header({ title, onBack }: { title: string; onBack: () => void }) {
    return <ScreenHeader back={onBack} title={title} size="compact" />;
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
    return (
        <TouchableOpacity style={[styles.tab, active && styles.tabActive]} onPress={onPress} activeOpacity={0.8}>
            <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
        </TouchableOpacity>
    );
}

function Empty({ icon, text }: { icon: IconName; text: string }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.empty}>
            <Icon name={icon} size={32} color={c.textPrimary} />
            <Text style={styles.emptyText}>{text}</Text>
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    flex: { flex: 1 },
    centered: {
        flex: 1,
        backgroundColor: c.background,
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.xl,
        gap: spacing.md,
    },
    gateText: { ...textStyles.paragraphMedium, color: c.textSecondary, textAlign: 'center' },
    // Base's tab strip: labels on a hairline, the open one underlined in ink.
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: spacing.screen,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
        marginBottom: -StyleSheet.hairlineWidth,
    },
    tabActive: { borderBottomColor: c.textPrimary },
    tabText: { ...textStyles.labelMedium, color: c.textSecondary },
    tabTextActive: { color: c.textPrimary },
    tabContent: { paddingHorizontal: spacing.screen, paddingBottom: 120 },
    card: {
        paddingVertical: spacing.lg,
        gap: spacing.sm,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    cardTitle: { ...textStyles.labelMedium, color: c.textPrimary, flex: 1 },
    cardDate: { ...textStyles.paragraphXSmall, color: c.textSecondary },
    cardMessage: { ...textStyles.paragraphSmall, color: c.textPrimary },
    cardMeta: { ...textStyles.paragraphSmall, color: c.textSecondary },
    inviteCode: { ...textStyles.labelLarge, color: c.textPrimary, letterSpacing: 1, flex: 1 },
    actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
    actionButton: { flex: 1 },
    // The one floating element on the screen, so it is the one with elevation.
    // The wrapper carries the button's own fill and radius: iOS can only draw
    // a shadow cheaply from an opaque background, not from its children.
    fab: {
        position: 'absolute',
        left: spacing.screen,
        right: spacing.screen,
        bottom: spacing.xl,
        borderRadius: radii.sm,
        backgroundColor: c.action,
        shadowColor: c.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.16,
        shadowRadius: 12,
        elevation: 8,
    },
    sheetBody: { paddingBottom: spacing.md },
    sheetLabel: {
        ...textStyles.labelSmall,
        color: c.textPrimary,
        marginBottom: spacing.sm,
    },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
    chip: {
        minHeight: 36,
        justifyContent: 'center',
        paddingHorizontal: spacing.lg,
        borderRadius: radii.pill,
        backgroundColor: c.surfaceMuted,
    },
    chipActive: { backgroundColor: c.textPrimary },
    chipText: { ...textStyles.labelSmall, color: c.textPrimary },
    chipTextActive: { color: c.textInverse },
    input: {
        ...textStyles.paragraphMedium,
        lineHeight: undefined,
        minHeight: 48,
        backgroundColor: c.inputBackground,
        borderRadius: radii.sm,
        paddingHorizontal: spacing.md,
        color: c.textPrimary,
        marginBottom: spacing.xl,
    },
    createButton: { marginTop: spacing.sm },
    soonCard: { marginTop: spacing.xl, gap: spacing.xs },
    soonTitle: { ...textStyles.labelMedium, color: c.textPrimary },
    soonText: { ...textStyles.paragraphSmall, color: c.textSecondary },
    empty: { alignItems: 'center', paddingVertical: spacing['4xl'], gap: spacing.md, paddingHorizontal: spacing.xl },
    emptyText: { ...textStyles.paragraphMedium, color: c.textSecondary, textAlign: 'center' },
});
