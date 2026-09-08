import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl, SectionList, StatusBar, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Community } from '../../../types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome } from '@expo/vector-icons';
import { Sheet } from '../../../components/ui';
import { InviteService } from '../../../services/InviteService';
import { useCommunityList } from '../../../hooks/useCommunity';
import { roleLabel } from '../../../utils/labels';
import { useThemedStyles } from '../../../hooks/useThemedStyles';
import { useTheme } from '../../../hooks/useTheme';
import type { ThemeTokens } from '../../../theme';
import { useTabBarClearance } from '../../../hooks/useTabBarClearance';

export default function CommunitiesScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const tabBarClearance = useTabBarClearance();
    const router = useRouter();
    const { t } = useTranslation();
    const communityQuery = useCommunityList();
    const [codeSheetOpen, setCodeSheetOpen] = useState(false);
    const [code, setCode] = useState('');

    const redeemCode = () => {
        const normalized = InviteService.normalizeCode(code);
        if (!normalized) {
            Alert.alert(t('communities.emptyCodeTitle'), t('communities.emptyCodeMessage'));
            return;
        }
        setCodeSheetOpen(false);
        setCode('');
        router.push(`/invite/${normalized}` as any);
    };

    const sections = useMemo(() => {
        const all = communityQuery.data ?? [];
        const owned = all.filter((c) => c.viewer?.is_owner);
        const member = all.filter((c) => c.viewer?.is_member && !c.viewer?.is_owner);
        const discover = all.filter((c) => !c.viewer?.is_member);

        const newSections: { title: string; data: Community[] }[] = [];
        if (owned.length > 0) {
            newSections.push({ title: t('communities.ownedSection'), data: owned });
        }
        if (member.length > 0) {
            newSections.push({ title: t('communities.memberSection'), data: member });
        }
        if (discover.length > 0) {
            newSections.push({ title: t('communities.discoverSection'), data: discover });
        }
        return newSections;
    }, [communityQuery.data, t]);

    const onRefresh = () => {
        communityQuery.refetch();
    };

    if (communityQuery.isLoading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <StatusBar barStyle="dark-content" backgroundColor={c.background} />
                <View style={styles.centered}>
                    <ActivityIndicator size="large" color={c.brand} />
                </View>
            </SafeAreaView>
        );
    }

    if (communityQuery.isError) {
        const err = communityQuery.error;
        const message = (err as any)?.response?.data?.message || (err as any)?.message || t('communities.loadError');
        Alert.alert(t('communities.errorTitle'), message);
    }

    const renderCommunityItem = ({ item }: { item: Community }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/(community)/${item.slug ?? item.id}`)}
        >
            <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <View style={styles.iconCircle}>
                    <FontAwesome name="chevron-right" size={12} color={c.brand} />
                </View>
            </View>
            <Text style={styles.cardDescription} numberOfLines={2}>{item.description}</Text>
            
            <View style={styles.cardFooter}>
                <View style={styles.metaPill}>
                    <FontAwesome name="users" size={11} color={c.brand} style={{ marginRight: 6 }} />
                    <Text style={styles.metaText}>{t('communities.membersCount', { count: item.member_count ?? 0 })}</Text>
                </View>
                {item.viewer?.is_owner ? (
                    <View style={styles.ownerPill}>
                        <Text style={styles.ownerPillText}>{roleLabel('owner')}</Text>
                    </View>
                ) : item.viewer?.is_member ? (
                    <View style={styles.memberPill}>
                        <Text style={styles.memberPillText}>{roleLabel('member')}</Text>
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
            <StatusBar barStyle="dark-content" backgroundColor={c.background} />
            <View style={styles.header}>
                <Text style={styles.headerTitle}>{t('tabs.communities')}</Text>
                <View style={styles.headerActions}>
                    <TouchableOpacity
                        style={styles.codeButton}
                        onPress={() => setCodeSheetOpen(true)}
                    >
                        <FontAwesome name="ticket" size={15} color={c.brand} />
                        <Text style={styles.codeButtonText}>{t('communities.code')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.createButton}
                        onPress={() => router.push('/(community)/create')}
                    >
                        <FontAwesome name="plus" size={16} color={c.brand} />
                        <Text style={styles.createButtonText}>{t('communities.create')}</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <SectionList
                sections={sections}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderCommunityItem}
                renderSectionHeader={renderSectionHeader}
                refreshControl={
                    <RefreshControl refreshing={communityQuery.isFetching} onRefresh={onRefresh} colors={[c.brand]} />
                }
                ListEmptyComponent={() => (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>{t('communities.empty')}</Text>
                        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
                            <Text style={styles.refreshButtonText}>{t('communities.refresh')}</Text>
                        </TouchableOpacity>
                    </View>
                )}
                contentContainerStyle={[styles.listContent, { paddingBottom: tabBarClearance }]}
                stickySectionHeadersEnabled={false}
            />

            <Sheet
                visible={codeSheetOpen}
                onClose={() => setCodeSheetOpen(false)}
                title={t('communities.joinWithCode')}
            >
                <View style={styles.codeSheetBody}>
                    <Text style={styles.codeSheetHint}>{t('communities.codeHint')}</Text>
                    <TextInput
                        style={styles.codeInput}
                        value={code}
                        onChangeText={(value) => setCode(value.toUpperCase())}
                        placeholder="ABC123"
                        placeholderTextColor={c.textSecondary}
                        autoCapitalize="characters"
                        autoCorrect={false}
                        returnKeyType="go"
                        onSubmitEditing={redeemCode}
                    />
                    <TouchableOpacity style={styles.codeSubmit} onPress={redeemCode} activeOpacity={0.85}>
                        <Text style={styles.codeSubmitText}>{t('common.continue')}</Text>
                    </TouchableOpacity>
                </View>
            </Sheet>
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: c.background,
    },
    centered: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: c.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 24,
        backgroundColor: c.background,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: c.brand,
        letterSpacing: -0.5,
    },
    createButton: {
        backgroundColor: c.highlight,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 24,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 4,
        shadowColor: c.highlight,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    createButtonText: {
        color: c.brand,
        fontWeight: 'bold',
        marginLeft: 6,
        fontSize: 14,
    },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    codeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: c.brandSubtleStrong,
        backgroundColor: c.surface,
    },
    codeButtonText: { color: c.brand, fontWeight: 'bold', fontSize: 14 },
    codeSheetBody: { paddingBottom: 12, gap: 16 },
    codeSheetHint: { fontSize: 14, color: c.textSecondary, lineHeight: 20 },
    codeInput: {
        backgroundColor: c.background,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 16,
        fontSize: 20,
        fontWeight: '700',
        letterSpacing: 4,
        color: c.textPrimary,
        textAlign: 'center',
    },
    codeSubmit: {
        backgroundColor: c.brand,
        paddingVertical: 15,
        borderRadius: 14,
        alignItems: 'center',
    },
    codeSubmitText: { color: c.onBrand, fontSize: 16, fontWeight: 'bold' },
    listContent: {
        padding: 20,
    },
    sectionHeader: {
        marginBottom: 16,
        marginTop: 12,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: c.textPrimary,
        letterSpacing: 0.5,
    },
    card: {
        backgroundColor: c.surface,
        borderRadius: 20,
        padding: 20,
        marginBottom: 16,
        shadowColor: c.textPrimary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
        borderWidth: 1,
        borderColor: c.border,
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
        color: c.brand,
        flex: 1,
        marginRight: 12,
    },
    iconCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: c.brandSubtleStrong,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardDescription: {
        fontSize: 15,
        color: c.textSecondary,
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
        backgroundColor: c.brandSubtle,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    metaText: {
        fontSize: 13,
        color: c.brand,
        fontWeight: '500',
    },
    ownerPill: {
        backgroundColor: c.warningSubtle,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
    },
    ownerPillText: { fontSize: 12, color: c.warningText, fontWeight: '700' },
    memberPill: {
        backgroundColor: c.successSubtle,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 12,
    },
    memberPillText: { fontSize: 12, color: c.success, fontWeight: '700' },
    emptyContainer: {
        padding: 32,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 40,
    },
    emptyText: {
        fontSize: 16,
        color: c.textSecondary,
        textAlign: 'center',
        marginBottom: 16,
    },
    refreshButton: {
        padding: 12,
        backgroundColor: c.brandSubtleStrong,
        borderRadius: 12,
    },
    refreshButtonText: {
        color: c.brand,
        fontWeight: 'bold',
    },
});