import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { EmptyState, ScreenHeader, SkeletonRows, useToast } from '../../../../../../components/ui';
import { LoadErrorState } from '../../../../../../components/LoadErrorState';
import { VerificationBlock } from '../../../../../../components/communityAdmin/VerificationBlock';
import { ReasonSheet } from '../../../../../../components/communityAdmin/ReasonSheet';
import { apiMessage, personName } from '../../../../../../components/communityAdmin/format';
import { useCommunity } from '../../../../../../hooks/useCommunity';
import { usePendingVerifications, useReviewVerification } from '../../../../../../hooks/useCommunityAdmin';
import { useTabBarClearance } from '../../../../../../hooks/useTabBarClearance';
import type { PendingVerification } from '../../../../../../types';
import { useThemedStyles } from '../../../../../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../../../../../theme';
import { textStyles } from '../../../../../../constants/typography';
import { spacing } from '../../../../../../constants/spacing';

/** The queue where an admin checks members' declared data and verifies or rejects it. */
export default function VerificationsScreen() {
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const toast = useToast();
    const tabBarClearance = useTabBarClearance();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const communityQuery = useCommunity(slug);
    const community = communityQuery.data;
    const queue = usePendingVerifications(slug);
    const review = useReviewVerification(slug ?? '');
    const [rejecting, setRejecting] = useState<PendingVerification | null>(null);

    const items = queue.data ?? [];
    const canVerify = !!community?.viewer?.can_verify_members;
    const nameOf = (item: PendingVerification) =>
        personName(item.membership.user, t('verifications.userFallback', { id: item.membership.user_id }));

    const approve = (item: PendingVerification, docIds: number[]) =>
        review.mutate(
            {
                userId: item.membership.user_id,
                action: 'approve',
                payload: docIds.length ? { verified_document_ids: docIds } : {},
            },
            {
                onSuccess: () => toast.show(t('verifications.approvedToast', { name: nameOf(item) })),
                onError: (error) => toast.show(apiMessage(error, t('verifications.approveError'))),
            },
        );

    const reject = (reason: string | undefined) => {
        const item = rejecting;
        if (!item) return;
        review.mutate(
            { userId: item.membership.user_id, action: 'reject', payload: { review_note: reason ?? null } },
            {
                onSuccess: () => {
                    setRejecting(null);
                    toast.show(t('verifications.rejectedToast', { name: nameOf(item) }));
                },
                onError: (error) => toast.show(apiMessage(error, t('verifications.rejectError'))),
            },
        );
    };

    const busyUser = review.isPending ? review.variables?.userId : undefined;

    let body: React.ReactNode;
    if (communityQuery.isLoading || (canVerify && queue.isLoading)) {
        body = <SkeletonRows count={3} />;
    } else if (!community) {
        body = <LoadErrorState onRetry={() => void communityQuery.refetch()} />;
    } else if (!canVerify) {
        body = <Text style={styles.gateText}>{t('verifications.gateNoPermission')}</Text>;
    } else if (queue.isError && !queue.data) {
        body = <LoadErrorState onRetry={() => void queue.refetch()} />;
    } else if (items.length === 0) {
        body = <EmptyState title={t('verifications.empty')} message={t('verifications.emptyHint')} />;
    } else {
        body = (
            <>
                <Text style={styles.intro}>{t('verifications.intro')}</Text>
                {items.map((item) => (
                    <VerificationBlock
                        key={item.membership.id}
                        item={item}
                        name={nameOf(item)}
                        busy={busyUser === item.membership.user_id && review.variables?.action === 'approve'}
                        disabled={review.isPending}
                        onApprove={(docIds) => approve(item, docIds)}
                        onReject={() => setRejecting(item)}
                    />
                ))}
            </>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader back size="compact" title={t('verifications.title')} subtitle={community?.name} />
            <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarClearance }]}>
                <View>{body}</View>
            </ScrollView>
            <ReasonSheet
                visible={!!rejecting}
                onClose={() => setRejecting(null)}
                title={t('verifications.rejectTitle')}
                message={rejecting ? t('verifications.rejectMessage', { name: nameOf(rejecting) }) : ''}
                confirmLabel={t('verifications.rejectConfirm')}
                loading={review.isPending}
                onConfirm={reject}
            />
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: c.background },
        content: { paddingHorizontal: spacing.screen, paddingTop: spacing.sm },
        gateText: { ...textStyles.paragraphMedium, color: c.textSecondary },
        intro: { ...textStyles.paragraphMedium, color: c.textSecondary, marginBottom: spacing.xs },
    });
