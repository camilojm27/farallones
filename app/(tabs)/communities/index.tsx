import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, RefreshControl, SectionList, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Community } from '../../../types';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Avatar, Badge, Button, Input, ListItem, ScreenHeader, SectionHeader, Sheet } from '../../../components/ui';
import { InviteService } from '../../../services/InviteService';
import { useCommunityList } from '../../../hooks/useCommunity';
import { roleLabel } from '../../../utils/labels';
import { textStyles } from '../../../constants/typography';
import { spacing } from '../../../constants/spacing';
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

    const header = (
        <ScreenHeader
            style={styles.header}
            title={t('tabs.communities')}
            actions={
                <>
                    <Button
                        title={t('communities.code')}
                        icon="ticket-outline"
                        variant="secondary"
                        size="small"
                        onPress={() => setCodeSheetOpen(true)}
                    />
                    <Button
                        title={t('communities.create')}
                        icon="add"
                        size="small"
                        onPress={() => router.push('/(community)/create')}
                    />
                </>
            }
        />
    );

    if (communityQuery.isLoading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.gutter}>{header}</View>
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

    const renderCommunityItem = ({ item }: { item: Community }) => {
        const members = t('communities.membersCount', { count: item.member_count ?? 0 });
        return (
            <ListItem
                title={item.name}
                description={item.description ? `${members} · ${item.description}` : members}
                leading={
                    <Avatar
                        name={item.name}
                        source={item.avatar_url ? { uri: item.avatar_url } : null}
                        size={48}
                    />
                }
                trailing={
                    item.viewer?.is_owner ? (
                        <Badge label={roleLabel('owner')} variant="highlight" />
                    ) : item.viewer?.is_member ? (
                        <Badge label={roleLabel('member')} />
                    ) : (
                        <Ionicons name="chevron-forward" size={20} color={c.textMuted} />
                    )
                }
                divider
                onPress={() => router.push(`/(community)/${item.slug ?? item.id}`)}
            />
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <SectionList
                sections={sections}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderCommunityItem}
                renderSectionHeader={({ section: { title } }) => <SectionHeader title={title} />}
                ListHeaderComponent={header}
                refreshControl={
                    <RefreshControl refreshing={communityQuery.isFetching} onRefresh={onRefresh} tintColor={c.brand} colors={[c.brand]} />
                }
                ListEmptyComponent={() => (
                    <View style={styles.emptyContainer}>
                        <Ionicons name="people-outline" size={32} color={c.textPrimary} />
                        <Text style={styles.emptyText}>{t('communities.empty')}</Text>
                        <Button title={t('communities.refresh')} variant="secondary" size="small" onPress={onRefresh} />
                    </View>
                )}
                contentContainerStyle={[styles.gutter, { paddingBottom: tabBarClearance }]}
                stickySectionHeadersEnabled={false}
            />

            <Sheet
                visible={codeSheetOpen}
                onClose={() => setCodeSheetOpen(false)}
                title={t('communities.joinWithCode')}
            >
                <Text style={styles.codeSheetHint}>{t('communities.codeHint')}</Text>
                <Input
                    value={code}
                    onChangeText={setCode}
                    placeholder="aBc123XyZ"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="go"
                    onSubmitEditing={redeemCode}
                    style={styles.codeInput}
                />
                <Button title={t('common.continue')} onPress={redeemCode} />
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
        gutter: {
            paddingHorizontal: spacing.screen,
        },
        header: {
            paddingHorizontal: 0,
        },
        centered: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
        },
        codeSheetHint: {
            ...textStyles.paragraphMedium,
            color: c.textSecondary,
            marginBottom: spacing.lg,
        },
        codeInput: {
            ...textStyles.headingXSmall,
            lineHeight: undefined,
            letterSpacing: 2,
            textAlign: 'center',
            minHeight: 56,
        },
        emptyContainer: {
            paddingVertical: spacing['3xl'],
            alignItems: 'flex-start',
            gap: spacing.md,
        },
        emptyText: {
            ...textStyles.paragraphMedium,
            color: c.textSecondary,
        },
    });
