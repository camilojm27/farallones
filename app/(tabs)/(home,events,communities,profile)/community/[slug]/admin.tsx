import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { ScreenHeader, Skeleton, SkeletonRows } from '../../../../../components/ui';
import { LoadErrorState } from '../../../../../components/LoadErrorState';
import { SegmentedControl, type Segment } from '../../../../../components/communityAdmin/SegmentedControl';
import { RequestsPanel } from '../../../../../components/communityAdmin/RequestsPanel';
import { InvitesPanel } from '../../../../../components/communityAdmin/InvitesPanel';
import { MorePanel } from '../../../../../components/communityAdmin/MorePanel';
import { textStyles } from '../../../../../constants/typography';
import { spacing } from '../../../../../constants/spacing';
import { radii } from '../../../../../constants/radii';
import { useCommunity } from '../../../../../hooks/useCommunity';
import { useJoinRequests, usePendingVerifications } from '../../../../../hooks/useCommunityAdmin';
import { useTabBarClearance } from '../../../../../hooks/useTabBarClearance';
import type { Community } from '../../../../../types';
import { useThemedStyles } from '../../../../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../../../../theme';

type Tab = 'requests' | 'invites' | 'more';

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

/**
 * Where an admin answers join requests, hands out invitations and reaches the
 * other management screens. The route orchestrates; each area is a panel in
 * `components/communityAdmin/`.
 */
export default function CommunityAdminScreen() {
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const tabBarClearance = useTabBarClearance();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const communityQuery = useCommunity(slug);
    const community = communityQuery.data;
    const viewer = community?.viewer;
    const canReview = !!viewer?.can_review_requests;
    const canInvite = !!viewer?.can_manage_invites;

    // Counts for the segment label and the "Más" rows; each query only runs
    // when the viewer may see that queue.
    const requestsQuery = useJoinRequests(canReview ? slug : undefined);
    const verificationsQuery = usePendingVerifications(viewer?.can_verify_members ? slug : undefined);
    const pendingRequests = (requestsQuery.data ?? []).filter((r) => r.status === 'pending');

    // FARA-66 — reviewers land on the requests tab. Derived once the
    // community has loaded (nothing renders before that), so it never flashes.
    const [chosenTab, setTab] = useState<Tab | null>(null);
    const tab: Tab = chosenTab ?? (canReview ? 'requests' : 'more');

    if (communityQuery.isLoading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScreenHeader back size="compact" title={t('admin.manage')} />
                <View style={styles.content}>
                    <Skeleton height={48} radius={radii.pill} style={styles.skeletonTrack} />
                    <SkeletonRows count={3} />
                </View>
            </SafeAreaView>
        );
    }

    if (!community) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScreenHeader back size="compact" title={t('admin.manage')} />
                <View style={styles.content}>
                    <LoadErrorState onRetry={() => void communityQuery.refetch()} />
                </View>
            </SafeAreaView>
        );
    }

    if (!canManage(viewer)) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScreenHeader back size="compact" title={t('admin.manage')} subtitle={community.name} />
                <View style={styles.content}>
                    <Text style={styles.gateText}>{t('admin.gateNoPermission')}</Text>
                </View>
            </SafeAreaView>
        );
    }

    const segments: Segment<Tab>[] = [];
    if (canReview) {
        const count = pendingRequests.length;
        segments.push({
            key: 'requests',
            label: t('admin.tabRequests'),
            count,
            accessibilityLabel: count
                ? t('admin.tabRequestsA11y', { count })
                : t('admin.tabRequests'),
        });
    }
    if (canInvite) segments.push({ key: 'invites', label: t('admin.tabInvites') });
    segments.push({ key: 'more', label: t('admin.tabMore') });

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader back size="compact" title={t('admin.manage')} subtitle={community.name} />

            {segments.length > 1 ? (
                <View style={styles.segments}>
                    <SegmentedControl segments={segments} value={tab} onChange={setTab} />
                </View>
            ) : null}

            <ScrollView
                contentContainerStyle={[styles.content, { paddingBottom: tabBarClearance }]}
                keyboardShouldPersistTaps="handled"
            >
                {tab === 'requests' && canReview ? (
                    <RequestsPanel slug={slug} query={requestsQuery} requests={pendingRequests} />
                ) : null}
                {tab === 'invites' && canInvite ? (
                    <InvitesPanel
                        slug={slug}
                        communityName={community.name}
                        canRevoke={!!viewer?.can_revoke_invites}
                    />
                ) : null}
                {tab === 'more' ? (
                    <MorePanel
                        slug={slug}
                        viewer={viewer}
                        memberCount={community.member_count}
                        pendingVerifications={verificationsQuery.data?.length}
                    />
                ) : null}
            </ScrollView>
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: c.background },
        segments: { paddingHorizontal: spacing.screen, paddingBottom: spacing.sm },
        content: { paddingHorizontal: spacing.screen, paddingTop: spacing.sm },
        skeletonTrack: { marginBottom: spacing.xl },
        gateText: { ...textStyles.paragraphMedium, color: c.textSecondary },
    });
