import { useTabBarClearance } from '../../../../../hooks/useTabBarClearance';
import React, { useCallback, useContext, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { spacing } from '../../../../../constants/spacing';
import {
    ConfirmSheet,
    EmptyState,
    Input,
    ScreenHeader,
    SkeletonRows,
    useToast,
} from '../../../../../components/ui';
import { LoadErrorState } from '../../../../../components/LoadErrorState';
import { MemberRow } from '../../../../../components/communityAdmin/MemberRow';
import { MemberActionsSheet } from '../../../../../components/communityAdmin/MemberActionsSheet';
import { apiMessage, personName } from '../../../../../components/communityAdmin/format';
import { AuthContext } from '../../../../../context/AuthContext';
import { useCommunity, useCommunityMembers } from '../../../../../hooks/useCommunity';
import {
    useBanMember,
    useRemoveMember,
    useTransferOwnership,
    useUpdateMemberRole,
} from '../../../../../hooks/useCommunityAdmin';
import { roleLabel } from '../../../../../utils/labels';
import type { CommunityMember, CommunityRoleKey } from '../../../../../types';
import { useThemedStyles } from '../../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../../theme';

/** Past this many members the list gets a search field. */
const SEARCH_THRESHOLD = 12;
/** Time for one sheet to slide away before the next one opens. */
const SHEET_SWAP_DELAY = 350;

export default function MembersScreen() {
    const tabBarClearance = useTabBarClearance();
    const { tokens: c } = useTheme();
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const toast = useToast();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const { user } = useContext(AuthContext);
    const deletedLabel = t('members.deletedUser');
    const [refreshing, setRefreshing] = useState(false);
    const [selected, setSelected] = useState<CommunityMember | null>(null);
    const [removing, setRemoving] = useState<CommunityMember | null>(null);
    const [query, setQuery] = useState('');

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
        updateRole.isPending || removeMember.isPending || banMember.isPending || transferOwnership.isPending;

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await Promise.all([communityQuery.refetch(), membersQuery.refetch()]);
        setRefreshing(false);
    }, [communityQuery, membersQuery]);

    const members = useMemo(() => membersQuery.data ?? [], [membersQuery.data]);
    const total = communityQuery.data?.member_count ?? members.length;
    const nameOf = useCallback((member: CommunityMember) => personName(member.user, deletedLabel), [deletedLabel]);

    const visible = useMemo(() => {
        const needle = query.trim().toLocaleLowerCase();
        if (!needle) return members;
        return members.filter((m) =>
            [nameOf(m), m.user?.username ?? ''].some((v) => v.toLocaleLowerCase().includes(needle)),
        );
    }, [members, query, nameOf]);

    const closeSheet = () => setSelected(null);
    const fail = (err: unknown, fallback: string) => toast.show(apiMessage(err, fallback));

    // Who can act on whom is unchanged: never yourself, never the owner
    // (ownership only moves through a transfer).
    const isManageable = (member: CommunityMember) =>
        hasAnyAction && member.user_id !== user?.id && member.role_key !== 'owner';

    const onChangeRole = (member: CommunityMember, roleKey: CommunityRoleKey) => {
        updateRole.mutate(
            { userId: member.user_id, roleKey },
            {
                onSuccess: () => {
                    closeSheet();
                    toast.show(t('members.roleChangedToast', { name: nameOf(member), role: roleLabel(roleKey).toLowerCase() }));
                },
                onError: (e) => fail(e, t('members.errorRole')),
            },
        );
    };

    const runBan = (member: CommunityMember, action: 'ban' | 'unban') =>
        banMember.mutate(
            { userId: member.user_id, action },
            {
                onSuccess: () => {
                    closeSheet();
                    toast.show(t(action === 'ban' ? 'members.bannedToast' : 'members.unbannedToast', { name: nameOf(member) }));
                },
                onError: (e) => fail(e, t('members.errorBan')),
            },
        );

    const onToggleBan = (member: CommunityMember) => {
        if (member.status === 'banned' ? !viewer?.can_unban_members : !viewer?.can_ban_members) return;
        if (member.status === 'banned') {
            runBan(member, 'unban');
            return;
        }
        // Banning shuts someone out for good: system alert.
        Alert.alert(t('members.banTitle'), t('members.banMessage', { name: nameOf(member) }), [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('members.banConfirm'), style: 'destructive', onPress: () => runBan(member, 'ban') },
        ]);
    };

    const onRemove = (member: CommunityMember) => {
        closeSheet();
        // One modal at a time: let the actions sheet slide away before the
        // confirmation slides in (iOS drops a modal presented mid-dismiss).
        setTimeout(() => setRemoving(member), SHEET_SWAP_DELAY);
    };

    const confirmRemove = () => {
        const member = removing;
        if (!member) return;
        setRemoving(null);
        removeMember.mutate(member.user_id, {
            onSuccess: () => toast.show(t('members.removedToast', { name: nameOf(member) })),
            onError: (e) => fail(e, t('members.errorRemove')),
        });
    };

    const onTransfer = (member: CommunityMember) => {
        // Irreversible for the viewer: system alert.
        Alert.alert(t('members.transferTitle'), t('members.transferMessage', { name: nameOf(member) }), [
            { text: t('common.cancel'), style: 'cancel' },
            {
                text: t('members.transferConfirm'),
                style: 'destructive',
                onPress: () =>
                    transferOwnership.mutate(member.user_id, {
                        onSuccess: () => {
                            closeSheet();
                            toast.show(t('members.transferredToast', { name: nameOf(member) }));
                        },
                        onError: (e) => fail(e, t('members.errorTransfer')),
                    }),
            },
        ]);
    };

    const openMember = (member: CommunityMember) => {
        if (!isManageable(member)) return;
        setSelected(member);
    };

    const loading = membersQuery.isLoading && !refreshing;
    const failed = membersQuery.isError && !membersQuery.data;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader
                back
                size="compact"
                title={t('members.title')}
                subtitle={t('members.people', { count: total })}
            />

            {loading ? (
                <View style={styles.listContent}>
                    <SkeletonRows count={6} />
                </View>
            ) : failed ? (
                <View style={styles.listContent}>
                    <LoadErrorState onRetry={() => void membersQuery.refetch()} />
                </View>
            ) : (
                <FlatList
                    data={visible}
                    keyExtractor={(item) => String(item.id)}
                    contentContainerStyle={[styles.listContent, { paddingBottom: tabBarClearance }]}
                    keyboardShouldPersistTaps="handled"
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[c.brand]} tintColor={c.brand} />
                    }
                    ListHeaderComponent={
                        members.length > SEARCH_THRESHOLD ? (
                            <Input
                                value={query}
                                onChangeText={setQuery}
                                placeholder={t('members.searchPlaceholder')}
                                accessibilityLabel={t('members.searchPlaceholder')}
                                autoCorrect={false}
                                returnKeyType="search"
                                clearButtonMode="while-editing"
                            />
                        ) : undefined
                    }
                    renderItem={({ item }) => (
                        <MemberRow
                            member={item}
                            name={nameOf(item)}
                            manageable={isManageable(item)}
                            onPress={() => openMember(item)}
                        />
                    )}
                    ListEmptyComponent={
                        query.trim() ? (
                            <EmptyState title={t('members.noMatches', { query: query.trim() })} />
                        ) : (
                            <EmptyState title={t('members.empty')} message={t('members.emptyHint')} />
                        )
                    }
                />
            )}

            <MemberActionsSheet
                member={selected}
                name={selected ? nameOf(selected) : ''}
                onClose={closeSheet}
                disabled={actionPending}
                canManageRoles={canManageRoles}
                canTransfer={canTransfer}
                canBanThis={
                    !!selected &&
                    !!(selected.status === 'banned' ? viewer?.can_unban_members : viewer?.can_ban_members)
                }
                canRemove={canRemove}
                onChangeRole={onChangeRole}
                onToggleBan={onToggleBan}
                onRemove={onRemove}
                onTransfer={onTransfer}
            />

            <ConfirmSheet
                visible={!!removing}
                onClose={() => setRemoving(null)}
                title={t('members.removeTitle')}
                message={removing ? t('members.removeMessage', { name: nameOf(removing) }) : ''}
                confirmLabel={t('members.removeConfirm')}
                confirmVariant="danger"
                onConfirm={confirmRemove}
            />
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: c.background },
        listContent: { paddingHorizontal: spacing.screen, paddingTop: spacing.sm },
    });
