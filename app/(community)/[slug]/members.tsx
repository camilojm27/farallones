import React, { useCallback, useContext, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { COLORS } from '../../../constants/Colors';
import { RoleBadge } from '../../../components/RoleBadge';
import { Sheet } from '../../../components/ui';
import { AuthContext } from '../../../context/AuthContext';
import { useCommunity, useCommunityMembers } from '../../../hooks/useCommunity';
import {
    useBanMember,
    useRemoveMember,
    useTransferOwnership,
    useUpdateMemberRole,
} from '../../../hooks/useCommunityAdmin';
import { roleLabel, memberStatusLabel } from '../../../utils/labels';
import type { CommunityMember, CommunityRoleKey } from '../../../types';

function fullName(member: CommunityMember, deletedLabel: string) {
    const u = member.user;
    if (!u) return deletedLabel;
    const name = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim();
    return name || u.username || u.email;
}

function initials(member: CommunityMember) {
    const u = member.user;
    if (!u) return '?';
    const a = (u.first_name?.[0] ?? '').toUpperCase();
    const b = (u.last_name?.[0] ?? '').toUpperCase();
    return a + b || u.username?.[0]?.toUpperCase() || '?';
}

export default function MembersScreen() {
    const router = useRouter();
    const { t } = useTranslation();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const { user } = useContext(AuthContext);
    const deletedLabel = t('members.deletedUser');
    const [refreshing, setRefreshing] = useState(false);
    const [selected, setSelected] = useState<CommunityMember | null>(null);

    const communityQuery = useCommunity(slug);
    const membersQuery = useCommunityMembers(slug);

    const updateRole = useUpdateMemberRole(slug ?? '');
    const removeMember = useRemoveMember(slug ?? '');
    const banMember = useBanMember(slug ?? '');
    const transferOwnership = useTransferOwnership(slug ?? '');

    const viewer = communityQuery.data?.viewer;
    const canManageRoles = !!viewer?.can_manage_members;
    const canRemove = !!viewer?.can_remove_members;
    const canBan = !!viewer?.can_ban_members;
    const canTransfer = !!viewer?.can_transfer_ownership;
    const hasAnyAction = canManageRoles || canRemove || canBan || canTransfer;

    const actionPending =
        updateRole.isPending ||
        removeMember.isPending ||
        banMember.isPending ||
        transferOwnership.isPending;

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await Promise.all([communityQuery.refetch(), membersQuery.refetch()]);
        setRefreshing(false);
    }, [communityQuery, membersQuery]);

    const members = membersQuery.data ?? [];
    const total = communityQuery.data?.member_count ?? members.length;

    const closeSheet = () => setSelected(null);

    const handleError = (err: any, fallback: string) =>
        Alert.alert(t('members.errorTitle'), err?.response?.data?.message ?? fallback);

    const onChangeRole = (member: CommunityMember, roleKey: CommunityRoleKey) => {
        updateRole.mutate(
            { userId: member.user_id, roleKey },
            { onSuccess: closeSheet, onError: (e) => handleError(e, t('members.errorRole')) },
        );
    };

    const onToggleBan = (member: CommunityMember) => {
        const action = member.status === 'banned' ? 'unban' : 'ban';
        banMember.mutate(
            { userId: member.user_id, action },
            { onSuccess: closeSheet, onError: (e) => handleError(e, t('members.errorBan')) },
        );
    };

    const onRemove = (member: CommunityMember) => {
        Alert.alert(
            t('members.removeTitle'),
            t('members.removeMessage', { name: fullName(member, deletedLabel) }),
            [
                { text: t('common.cancel'), style: 'cancel' },
                {
                    text: t('members.removeConfirm'),
                    style: 'destructive',
                    onPress: () =>
                        removeMember.mutate(member.user_id, {
                            onSuccess: closeSheet,
                            onError: (e) => handleError(e, t('members.errorRemove')),
                        }),
                },
            ],
        );
    };

    const onTransfer = (member: CommunityMember) => {
        Alert.alert(
            t('members.transferTitle'),
            t('members.transferMessage', { name: fullName(member, deletedLabel) }),
            [
                { text: t('common.cancel'), style: 'cancel' },
                {
                    text: t('members.transferConfirm'),
                    style: 'destructive',
                    onPress: () =>
                        transferOwnership.mutate(member.user_id, {
                            onSuccess: closeSheet,
                            onError: (e) => handleError(e, t('members.errorTransfer')),
                        }),
                },
            ],
        );
    };

    const openMember = (member: CommunityMember) => {
        if (!hasAnyAction) return;
        if (member.user_id === user?.id) return; // no self-management
        if (member.role_key === 'owner') return; // owner is managed via transfer only
        setSelected(member);
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.back()}
                    accessibilityLabel={t('common.back')}
                >
                    <Ionicons name="arrow-back" size={22} color={COLORS.primary} />
                </TouchableOpacity>
                <View style={styles.headerTextWrap}>
                    <Text style={styles.headerTitle}>{t('members.title')}</Text>
                    <Text style={styles.headerSubtitle}>
                        {t('members.people', { count: total })}
                    </Text>
                </View>
                <View style={styles.headerSpacer} />
            </View>

            {membersQuery.isLoading && !refreshing ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <FlatList
                    data={members}
                    keyExtractor={(item) => String(item.id)}
                    contentContainerStyle={styles.listContent}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={[COLORS.primary]}
                            tintColor={COLORS.primary}
                        />
                    }
                    renderItem={({ item }) => {
                        const manageable =
                            hasAnyAction && item.user_id !== user?.id && item.role_key !== 'owner';
                        return (
                            <TouchableOpacity
                                style={styles.memberRow}
                                onPress={() => openMember(item)}
                                activeOpacity={manageable ? 0.6 : 1}
                                disabled={!manageable}
                            >
                                <View style={styles.avatar}>
                                    <Text style={styles.avatarText}>{initials(item)}</Text>
                                </View>
                                <View style={styles.memberInfo}>
                                    <Text style={styles.memberName} numberOfLines={1}>
                                        {fullName(item, deletedLabel)}
                                    </Text>
                                    <View style={styles.memberMetaRow}>
                                        {item.user?.username ? (
                                            <Text style={styles.memberUsername}>
                                                @{item.user.username}
                                            </Text>
                                        ) : null}
                                        {item.verification_status === 'pending_verification' ? (
                                            <Text style={styles.pendingTag}>{t('members.pending')}</Text>
                                        ) : null}
                                        {item.status !== 'active' ? (
                                            <Text style={styles.statusTag}>
                                                {memberStatusLabel(item.status)}
                                            </Text>
                                        ) : null}
                                    </View>
                                </View>
                                <RoleBadge role={item.role_key} size="sm" />
                                {manageable ? (
                                    <Ionicons
                                        name="ellipsis-vertical"
                                        size={16}
                                        color={COLORS.gray}
                                        style={{ marginLeft: 6 }}
                                    />
                                ) : null}
                            </TouchableOpacity>
                        );
                    }}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Ionicons name="people-outline" size={36} color={COLORS.gray} />
                            <Text style={styles.emptyText}>{t('members.empty')}</Text>
                        </View>
                    }
                />
            )}

            <Sheet
                visible={!!selected}
                onClose={closeSheet}
                title={selected ? fullName(selected, deletedLabel) : undefined}
            >
                {selected ? (
                    <View style={styles.sheetBody}>
                        {canManageRoles ? (
                            <>
                                <Text style={styles.sheetLabel}>{t('members.roleLabel')}</Text>
                                <View style={styles.chipRow}>
                                    {(['member', 'moderator', 'admin'] as CommunityRoleKey[]).map(
                                        (r) => {
                                            const active = selected.role_key === r;
                                            return (
                                                <TouchableOpacity
                                                    key={r}
                                                    style={[styles.chip, active && styles.chipActive]}
                                                    onPress={() => !active && onChangeRole(selected, r)}
                                                    disabled={actionPending}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.chipText,
                                                            active && styles.chipTextActive,
                                                        ]}
                                                    >
                                                        {roleLabel(r)}
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        },
                                    )}
                                </View>
                            </>
                        ) : null}

                        {canTransfer &&
                        selected.status === 'active' &&
                        selected.verification_status === 'approved' ? (
                            <ActionRow
                                icon="swap-horizontal-outline"
                                label={t('members.transfer')}
                                onPress={() => onTransfer(selected)}
                                disabled={actionPending}
                            />
                        ) : null}

                        {canBan ? (
                            <ActionRow
                                icon={
                                    selected.status === 'banned'
                                        ? 'lock-open-outline'
                                        : 'ban-outline'
                                }
                                label={
                                    selected.status === 'banned'
                                        ? t('members.unban')
                                        : t('members.ban')
                                }
                                onPress={() => onToggleBan(selected)}
                                disabled={actionPending}
                            />
                        ) : null}

                        {canRemove && selected.status !== 'removed' ? (
                            <ActionRow
                                icon="person-remove-outline"
                                label={t('members.remove')}
                                destructive
                                onPress={() => onRemove(selected)}
                                disabled={actionPending}
                            />
                        ) : null}

                        {actionPending ? (
                            <ActivityIndicator color={COLORS.primary} style={{ marginTop: 12 }} />
                        ) : null}
                    </View>
                ) : null}
            </Sheet>
        </SafeAreaView>
    );
}

function ActionRow({
    icon,
    label,
    onPress,
    destructive,
    disabled,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
    destructive?: boolean;
    disabled?: boolean;
}) {
    return (
        <TouchableOpacity
            style={styles.actionRow}
            onPress={onPress}
            disabled={disabled}
            activeOpacity={0.7}
        >
            <Ionicons name={icon} size={20} color={destructive ? '#FF6B6B' : COLORS.primary} />
            <Text style={[styles.actionLabel, destructive && styles.actionLabelDestructive]}>
                {label}
            </Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: 'rgba(107, 76, 154, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTextWrap: { flex: 1, marginLeft: 12 },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.text },
    headerSubtitle: { fontSize: 13, color: COLORS.gray, marginTop: 2 },
    headerSpacer: { width: 40 },
    listContent: { paddingHorizontal: 20, paddingBottom: 60, paddingTop: 8 },
    memberRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.white,
        borderRadius: 14,
        padding: 14,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(107, 76, 154, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    avatarText: { color: COLORS.primary, fontWeight: '700', fontSize: 15 },
    memberInfo: { flex: 1, marginRight: 8 },
    memberName: { color: COLORS.text, fontWeight: '700', fontSize: 15 },
    memberMetaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 2 },
    memberUsername: { color: COLORS.gray, fontSize: 13 },
    pendingTag: {
        color: COLORS.secondary,
        fontSize: 11,
        fontWeight: '700',
        backgroundColor: 'rgba(245, 184, 0, 0.14)',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 6,
        overflow: 'hidden',
    },
    statusTag: {
        color: '#FF6B6B',
        fontSize: 11,
        fontWeight: '700',
        backgroundColor: 'rgba(255, 107, 107, 0.12)',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 6,
        overflow: 'hidden',
    },
    empty: { alignItems: 'center', paddingVertical: 64, gap: 12 },
    emptyText: { color: COLORS.gray, fontSize: 14 },
    sheetBody: { paddingBottom: 12 },
    sheetLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: COLORS.gray,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 10,
    },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
    chip: {
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
        backgroundColor: COLORS.white,
    },
    chipActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(107, 76, 154, 0.08)' },
    chipText: { fontSize: 14, color: COLORS.gray, fontWeight: '600' },
    chipTextActive: { color: COLORS.primary },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 14,
        borderTopWidth: 1,
        borderTopColor: COLORS.lightGray,
    },
    actionLabel: { fontSize: 15, fontWeight: '600', color: COLORS.text },
    actionLabelDestructive: { color: '#FF6B6B' },
});
