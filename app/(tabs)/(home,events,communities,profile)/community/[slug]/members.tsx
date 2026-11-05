import { useTabBarClearance } from '../../../../../hooks/useTabBarClearance';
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
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../../../../components/ui/Icon';
import { useTranslation } from 'react-i18next';
import { RoleBadge } from '../../../../../components/RoleBadge';
import { textStyles } from '../../../../../constants/typography';
import { spacing } from '../../../../../constants/spacing';
import { radii } from '../../../../../constants/radii';
import { ListItem, ScreenHeader, Sheet } from '../../../../../components/ui';
import { AuthContext } from '../../../../../context/AuthContext';
import { useCommunity, useCommunityMembers } from '../../../../../hooks/useCommunity';
import {
    useBanMember,
    useRemoveMember,
    useTransferOwnership,
    useUpdateMemberRole,
} from '../../../../../hooks/useCommunityAdmin';
import { roleLabel, memberStatusLabel } from '../../../../../utils/labels';
import type { CommunityMember, CommunityRoleKey } from '../../../../../types';
import { useThemedStyles } from '../../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../../theme';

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
    const tabBarClearance = useTabBarClearance();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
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
    const canBan = !!viewer?.can_ban_members || !!viewer?.can_unban_members;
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
        if (member.status === 'banned' ? !viewer?.can_unban_members : !viewer?.can_ban_members) return;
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
            <ScreenHeader
                back
                size="compact"
                title={t('members.title')}
                subtitle={t('members.people', { count: total })}
            />

            {membersQuery.isLoading && !refreshing ? (
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={c.brand} />
                </View>
            ) : (
                <FlatList
                    data={members}
                    keyExtractor={(item) => String(item.id)}
                    contentContainerStyle={[styles.listContent, { paddingBottom: tabBarClearance }]}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={[c.brand]}
                            tintColor={c.brand}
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
                                    <Icon
                                        name="ellipsis-horizontal"
                                        size={18}
                                        color={c.textSecondary}
                                    />
                                ) : null}
                            </TouchableOpacity>
                        );
                    }}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Icon name="people-outline" size={32} color={c.textPrimary} />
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

                        {(selected.status === 'banned' ? viewer?.can_unban_members : viewer?.can_ban_members) ? (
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
                            <ActivityIndicator color={c.brand} style={{ marginTop: 12 }} />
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
    icon: IconName;
    label: string;
    onPress: () => void;
    destructive?: boolean;
    disabled?: boolean;
}) {
    return (
        <ListItem
            leading={icon}
            title={label}
            onPress={onPress}
            disabled={disabled}
            destructive={destructive}
            trailing={null}
        />
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    listContent: { paddingHorizontal: spacing.screen, paddingBottom: spacing['4xl'] },
    memberRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: 72,
        paddingVertical: spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: radii.pill,
        backgroundColor: c.brandSubtleStrong,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.xs,
    },
    avatarText: { ...textStyles.labelMedium, color: c.brandStrong },
    memberInfo: { flex: 1 },
    memberName: { ...textStyles.labelMedium, color: c.textPrimary },
    memberMetaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm, marginTop: 2 },
    memberUsername: { ...textStyles.paragraphSmall, color: c.textSecondary },
    pendingTag: {
        ...textStyles.labelXSmall,
        color: c.warningText,
        backgroundColor: c.warningSubtle,
        paddingHorizontal: spacing.sm,
        paddingVertical: 1,
        borderRadius: radii.xs,
        overflow: 'hidden',
    },
    statusTag: {
        ...textStyles.labelXSmall,
        color: c.dangerText,
        backgroundColor: c.dangerSubtle,
        paddingHorizontal: spacing.sm,
        paddingVertical: 1,
        borderRadius: radii.xs,
        overflow: 'hidden',
    },
    empty: { alignItems: 'center', paddingVertical: spacing['4xl'], gap: spacing.md },
    emptyText: { ...textStyles.paragraphMedium, color: c.textSecondary },
    sheetBody: { paddingBottom: spacing.md },
    sheetLabel: {
        ...textStyles.labelSmall,
        color: c.textPrimary,
        marginBottom: spacing.sm,
    },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
    // Base chips: gray pill at rest, inverted to ink when selected.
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
});
