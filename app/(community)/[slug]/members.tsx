import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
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
import { COLORS } from '../../../constants/Colors';
import { RoleBadge } from '../../../components/RoleBadge';
import { useCommunity, useCommunityMembers } from '../../../hooks/useCommunity';
import type { CommunityMember } from '../../../types';

function fullName(member: CommunityMember) {
    const u = member.user;
    if (!u) return 'Usuario eliminado';
    const name = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim();
    return name || u.username || u.email;
}

function initials(member: CommunityMember) {
    const u = member.user;
    if (!u) return '?';
    const a = (u.first_name?.[0] ?? '').toUpperCase();
    const b = (u.last_name?.[0] ?? '').toUpperCase();
    return (a + b) || u.username?.[0]?.toUpperCase() || '?';
}

export default function MembersScreen() {
    const router = useRouter();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const [refreshing, setRefreshing] = useState(false);

    const communityQuery = useCommunity(slug);
    const membersQuery = useCommunityMembers(slug);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await Promise.all([communityQuery.refetch(), membersQuery.refetch()]);
        setRefreshing(false);
    }, [communityQuery, membersQuery]);

    const members = membersQuery.data ?? [];
    const total = communityQuery.data?.member_count ?? members.length;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.back()}
                    accessibilityLabel="Volver"
                >
                    <Ionicons name="arrow-back" size={22} color={COLORS.primary} />
                </TouchableOpacity>
                <View style={styles.headerTextWrap}>
                    <Text style={styles.headerTitle}>Miembros</Text>
                    <Text style={styles.headerSubtitle}>
                        {total} {total === 1 ? 'persona' : 'personas'}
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
                    renderItem={({ item }) => (
                        <View style={styles.memberRow}>
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>
                                    {initials(item)}
                                </Text>
                            </View>
                            <View style={styles.memberInfo}>
                                <Text style={styles.memberName} numberOfLines={1}>
                                    {fullName(item)}
                                </Text>
                                {item.user?.username ? (
                                    <Text style={styles.memberUsername}>
                                        @{item.user.username}
                                    </Text>
                                ) : null}
                            </View>
                            <RoleBadge role={item.role_key} size="sm" />
                        </View>
                    )}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Ionicons
                                name="people-outline"
                                size={36}
                                color={COLORS.gray}
                            />
                            <Text style={styles.emptyText}>
                                Aún no hay miembros activos.
                            </Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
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
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: COLORS.text,
    },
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
    memberUsername: { color: COLORS.gray, fontSize: 13, marginTop: 2 },
    empty: {
        alignItems: 'center',
        paddingVertical: 64,
        gap: 12,
    },
    emptyText: { color: COLORS.gray, fontSize: 14 },
});
