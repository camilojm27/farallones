import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl, SectionList, StatusBar, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Community } from '../../../types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { COLORS } from '../../../constants/Colors';
import { useCommunityList } from '../../../hooks/useCommunity';

export default function CommunitiesScreen() {
    const router = useRouter();
    const communityQuery = useCommunityList();

    const sections = useMemo(() => {
        const all = communityQuery.data ?? [];
        const owned = all.filter((c) => c.viewer?.is_owner);
        const member = all.filter((c) => c.viewer?.is_member && !c.viewer?.is_owner);
        const discover = all.filter((c) => !c.viewer?.is_member);

        const newSections: { title: string; data: Community[] }[] = [];
        if (owned.length > 0) {
            newSections.push({ title: 'Administradas por mí', data: owned });
        }
        if (member.length > 0) {
            newSections.push({ title: 'Mis comunidades', data: member });
        }
        if (discover.length > 0) {
            newSections.push({ title: 'Descubrir comunidades', data: discover });
        }
        return newSections;
    }, [communityQuery.data]);

    const onRefresh = () => {
        communityQuery.refetch();
    };

    if (communityQuery.isLoading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            </SafeAreaView>
        );
    }

    if (communityQuery.isError) {
        const err = communityQuery.error;
        const message = (err as any)?.response?.data?.message || (err as any)?.message || 'No se pudieron cargar las comunidades';
        Alert.alert('Error', message);
    }

    const renderCommunityItem = ({ item }: { item: Community }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/(community)/${item.slug ?? item.id}`)}
        >
            <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <View style={styles.iconCircle}>
                    <FontAwesome name="chevron-right" size={12} color={COLORS.primary} />
                </View>
            </View>
            <Text style={styles.cardDescription} numberOfLines={2}>{item.description}</Text>
            
            <View style={styles.cardFooter}>
                <View style={styles.metaPill}>
                    <FontAwesome name="users" size={11} color={COLORS.primary} style={{ marginRight: 6 }} />
                    <Text style={styles.metaText}>{item.member_count ?? 0} miembros</Text>
                </View>
                {item.viewer?.is_owner ? (
                    <View style={styles.ownerPill}>
                        <Text style={styles.ownerPillText}>Owner</Text>
                    </View>
                ) : item.viewer?.is_member ? (
                    <View style={styles.memberPill}>
                        <Text style={styles.memberPillText}>Miembro</Text>
                    </View>
                ) : null}
            </View>
        </TouchableOpacity>
    );

    const renderSectionHeader = ({ section: { title } }: { section: { title: string } }) => (
        <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{title}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Comunidades</Text>
                <TouchableOpacity
                    style={styles.createButton}
                    onPress={() => router.push('/(community)/create')}
                >
                    <FontAwesome name="plus" size={16} color={COLORS.primary} />
                    <Text style={styles.createButtonText}>Crear</Text>
                </TouchableOpacity>
            </View>

            <SectionList
                sections={sections}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderCommunityItem}
                renderSectionHeader={renderSectionHeader}
                refreshControl={
                    <RefreshControl refreshing={communityQuery.isFetching} onRefresh={onRefresh} colors={[COLORS.primary]} />
                }
                ListEmptyComponent={() => (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No se encontraron comunidades.</Text>
                        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
                            <Text style={styles.refreshButtonText}>Actualizar</Text>
                        </TouchableOpacity>
                    </View>
                )}
                contentContainerStyle={styles.listContent}
                stickySectionHeadersEnabled={false}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 24,
        backgroundColor: COLORS.background,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: COLORS.primary,
        letterSpacing: -0.5,
    },
    createButton: {
        backgroundColor: COLORS.secondary,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 4,
        shadowColor: COLORS.secondary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    createButtonText: {
        color: COLORS.primary,
        fontWeight: 'bold',
        marginLeft: 6,
        fontSize: 14,
    },
    listContent: {
        padding: 20,
        paddingBottom: 100, // Make room for floating tab bar
    },
    sectionHeader: {
        marginBottom: 16,
        marginTop: 12,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.text,
        letterSpacing: 0.5,
    },
    card: {
        backgroundColor: COLORS.white,
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
        shadowColor: COLORS.text,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.primary,
        flex: 1,
        marginRight: 12,
    },
    iconCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(107, 76, 154, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardDescription: {
        fontSize: 15,
        color: COLORS.gray,
        lineHeight: 22,
        marginBottom: 16,
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    metaPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(107, 76, 154, 0.08)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    metaText: {
        fontSize: 13,
        color: COLORS.primary,
        fontWeight: '500',
    },
    ownerPill: {
        backgroundColor: 'rgba(245, 184, 0, 0.15)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
    },
    ownerPillText: { fontSize: 12, color: '#B07A00', fontWeight: '700' },
    memberPill: {
        backgroundColor: 'rgba(90, 140, 111, 0.12)',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
    },
    memberPillText: { fontSize: 12, color: COLORS.success, fontWeight: '700' },
    emptyContainer: {
        padding: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 40,
    },
    emptyText: {
        fontSize: 16,
        color: COLORS.gray,
        textAlign: 'center',
        marginBottom: 16,
    },
    refreshButton: {
        padding: 12,
        backgroundColor: 'rgba(107, 76, 154, 0.1)',
        borderRadius: 12,
    },
    refreshButtonText: {
        color: COLORS.primary,
        fontWeight: 'bold',
    },
});