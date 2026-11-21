import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { UseQueryResult } from '@tanstack/react-query';
import { Avatar, Button, EmptyState, SkeletonRows, useToast } from '../ui';
import { ExtraDataList } from '../ExtraDataList';
import { LoadErrorState } from '../LoadErrorState';
import { ReasonSheet } from './ReasonSheet';
import { apiMessage, askedWhen, personName } from './format';
import { useReviewJoinRequest } from '../../hooks/useCommunityAdmin';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import type { JoinRequest } from '../../types';

/** Join requests waiting for an answer, one block each. */
export function RequestsPanel({
    slug,
    query,
    requests,
}: {
    slug: string;
    query: UseQueryResult<JoinRequest[]>;
    requests: JoinRequest[];
}) {
    const { t } = useTranslation();
    const toast = useToast();
    const review = useReviewJoinRequest(slug);
    const [rejecting, setRejecting] = useState<JoinRequest | null>(null);

    const nameOf = (req: JoinRequest) =>
        personName(req.user, t('verifications.userFallback', { id: req.user_id }));

    const approve = (req: JoinRequest) =>
        review.mutate(
            { id: req.id, action: 'approve' },
            {
                onSuccess: () => toast.show(t('admin.approvedToast', { name: nameOf(req) })),
                onError: (error) => toast.show(apiMessage(error, t('admin.reviewError'))),
            },
        );

    const reject = (reason: string | undefined) => {
        const req = rejecting;
        if (!req) return;
        review.mutate(
            { id: req.id, action: 'reject', reviewNote: reason },
            {
                onSuccess: () => {
                    setRejecting(null);
                    toast.show(t('admin.rejectedToast', { name: nameOf(req) }));
                },
                onError: (error) => toast.show(apiMessage(error, t('admin.reviewError'))),
            },
        );
    };

    if (query.isLoading) return <SkeletonRows count={3} />;
    if (query.isError && !query.data) return <LoadErrorState onRetry={() => void query.refetch()} />;
    if (requests.length === 0) {
        return <EmptyState title={t('admin.noRequests')} message={t('admin.noRequestsHint')} />;
    }

    const busyId = review.isPending ? review.variables?.id : undefined;

    return (
        <View>
            {requests.map((req) => (
                <RequestBlock
                    key={req.id}
                    request={req}
                    name={nameOf(req)}
                    busy={busyId === req.id}
                    disabled={review.isPending}
                    onApprove={() => approve(req)}
                    onReject={() => setRejecting(req)}
                />
            ))}
            <ReasonSheet
                visible={!!rejecting}
                onClose={() => setRejecting(null)}
                title={t('admin.rejectRequestTitle')}
                message={rejecting ? t('admin.rejectRequestMessage', { name: nameOf(rejecting) }) : ''}
                confirmLabel={t('admin.rejectRequest')}
                loading={review.isPending}
                onConfirm={reject}
            />
        </View>
    );
}

function RequestBlock({
    request,
    name,
    busy,
    disabled,
    onApprove,
    onReject,
}: {
    request: JoinRequest;
    name: string;
    busy: boolean;
    disabled: boolean;
    onApprove: () => void;
    onReject: () => void;
}) {
    const { t } = useTranslation();
    const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.block}>
            <View style={styles.who}>
                <Avatar name={name} size={44} />
                <View style={styles.whoText}>
                    <Text style={styles.name} numberOfLines={2}>{name}</Text>
                    <Text style={styles.when}>{askedWhen(request.created_at)}</Text>
                </View>
            </View>
            {request.message ? (
                <View style={styles.quote}>
                    <Text style={styles.quoteText}>{t('admin.quoted', { message: request.message })}</Text>
                </View>
            ) : null}
            <ExtraDataList data={request.extra_data} />
            <View style={styles.actions}>
                <Button
                    title={t('admin.approve')}
                    variant="inverse"
                    size="small"
                    loading={busy}
                    disabled={disabled}
                    onPress={onApprove}
                />
                <Button title={t('admin.reject')} variant="ghost" size="small" disabled={disabled} onPress={onReject} />
            </View>
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        block: {
            paddingVertical: spacing.lg,
            gap: spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: c.border,
        },
        who: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
        whoText: { flex: 1, gap: 2 },
        name: { ...textStyles.labelMedium, color: c.textPrimary },
        when: { ...textStyles.paragraphSmall, color: c.textSecondary },
        quote: {
            borderLeftWidth: 2,
            borderLeftColor: c.borderStrong,
            paddingLeft: spacing.md,
        },
        quoteText: { ...textStyles.paragraphMedium, color: c.textPrimary },
        actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    });
