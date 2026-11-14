import { useTabBarClearance } from '../../../../../hooks/useTabBarClearance';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../../../../components/ui/Icon';
import { useTranslation } from 'react-i18next';
import { VisibilityBadge } from '../../../../../components/VisibilityBadge';
import { RoleBadge } from '../../../../../components/RoleBadge';
import { shareMessage } from '../../../../../utils/share';
import { Badge, Button, IconButton, ListItem, Notice, SectionHeader } from '../../../../../components/ui';
import { textStyles } from '../../../../../constants/typography';
import { spacing } from '../../../../../constants/spacing';
import { radii } from '../../../../../constants/radii';
import {
    useCommunity,
    useCommunityEvents,
    useLeaveCommunity,
    useCancelJoinRequest,
} from '../../../../../hooks/useCommunity';
import i18n from '../../../../../i18n';
import type { CommunityEvent } from '../../../../../types';
import { useThemedStyles } from '../../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../../theme';

function eventLocaleTag() {
    return i18n.language === 'en' ? 'en-US' : 'es-CO';
}

function getEventDay(value: string | null | undefined) {
    if (!value) return '';
    const date = new Date(value);
    return date.toLocaleDateString(eventLocaleTag(), { day: 'numeric' });
}

function getEventMonth(value: string | null | undefined) {
    if (!value) return '';
    const date = new Date(value);
    return date.toLocaleDateString(eventLocaleTag(), { month: 'short' }).toUpperCase().replace('.', '');
}

function getEventTime(value: string | null | undefined) {
    if (!value) return '';
    const date = new Date(value);
    return date.toLocaleTimeString(eventLocaleTag(), { hour: '2-digit', minute: '2-digit' });
}

export default function CommunityDetailScreen() {
    const tabBarClearance = useTabBarClearance();
    // A broken avatar image falls back to the initial rather than an empty hole.
    const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const { t } = useTranslation();
    const { slug, requestSent, verificationPending } = useLocalSearchParams<{
        slug: string;
        requestSent?: string;
        verificationPending?: string;
    }>();
    const [refreshing, setRefreshing] = useState(false);
    const requestAlertShownRef = useRef(false);

    const communityQuery = useCommunity(slug);
    const eventsQuery = useCommunityEvents(slug);

    const leave = useLeaveCommunity(slug ?? '');
    const cancelRequest = useCancelJoinRequest(slug ?? '');

    useEffect(() => {
        if (requestSent === '1' && !requestAlertShownRef.current) {
            requestAlertShownRef.current = true;
            Alert.alert(
                t('community.requestSentTitle'),
                t('community.requestSentMessage'),
            );
        } else if (verificationPending === '1' && !requestAlertShownRef.current) {
            // FARA-68 — joined through an invite, data still to be verified.
            requestAlertShownRef.current = true;
            Alert.alert(
                t('community.verificationPendingTitle'),
                t('community.verificationPendingMessage'),
            );
        }
    }, [requestSent, verificationPending, t]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await Promise.all([communityQuery.refetch(), eventsQuery.refetch()]);
        setRefreshing(false);
    }, [communityQuery, eventsQuery]);

    const community = communityQuery.data;
    const viewer = community?.viewer;
    const canEdit = !!viewer?.can_edit;
    const canManage =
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
        !!viewer?.can_edit;
    const canCreateEvents = !!viewer?.can_create_events;

    const handleJoin = async () => {
        if (!community) return;
        if (community.visibility === 'public_request') {
            router.push(`/community/${slug}/join` as any);
            return;
        }
        Alert.alert(
            t('community.privateTitle'),
            t('community.privateMessage'),
        );
    };

    const handleLeave = () => {
        Alert.alert(
            t('community.leaveTitle'),
            t('community.leaveMessage'),
            [
                { text: t('common.cancel'), style: 'cancel' },
                {
                    text: t('community.leaveConfirm'),
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await leave.mutateAsync();
                        } catch (error: any) {
                            Alert.alert(
                                t('community.errorTitle'),
                                error?.response?.data?.message ??
                                    t('community.leaveError'),
                            );
                        }
                    },
                },
            ],
        );
    };

    if (communityQuery.isLoading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={c.brand} />
            </View>
        );
    }

    if (!community) {
        return (
            <View style={styles.centered}>
                <Text style={styles.errorText}>{t('community.loadError')}</Text>
                <Button title={t('common.back')} variant="secondary" size="medium" onPress={() => router.back()} />
            </View>
        );
    }

    const actionLoading = leave.isPending || cancelRequest.isPending;
    const events = eventsQuery.data ?? [];

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={[styles.scroll, { paddingBottom: tabBarClearance }]}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={[c.brand]}
                        tintColor={c.brand}
                    />
                }
            >
                <View style={styles.cover}>
                    {community.cover_image_url ? (
                        <Image
                            source={{ uri: community.cover_image_url }}
                            style={styles.coverImage}
                        />
                    ) : (
                        <View style={styles.coverPlaceholder} />
                    )}

                    <SafeAreaView style={styles.headerOverlay} edges={['top']}>
                        <IconButton
                            icon="arrow-back"
                            variant="onImage"
                            onPress={() => router.back()}
                            accessibilityLabel={t('common.back')}
                        />
                        {canEdit || community?.share_url ? (
                            <View style={styles.headerActions}>
                                {community?.share_url ? (
                                    <IconButton
                                        icon="share-outline"
                                        variant="onImage"
                                        onPress={() => {
                                            if (community.share_url) {
                                                void shareMessage(t('community.shareMessage', { name: community.name, url: community.share_url }));
                                            }
                                        }}
                                        accessibilityLabel={t('community.share')}
                                    />
                                ) : null}
                                {canEdit ? (
                                    <IconButton
                                        icon="create-outline"
                                        variant="onImage"
                                        onPress={() => router.push(`/community/${slug}/edit`)}
                                        accessibilityLabel={t('common.edit')}
                                    />
                                ) : null}
                            </View>
                        ) : (
                            <View style={styles.iconButtonSpacer} />
                        )}
                    </SafeAreaView>
                </View>

                <View style={styles.body}>
                    <View style={styles.avatarContainer}>
                        {community.avatar_url && community.avatar_url !== failedAvatar ? (
                            <Image
                                source={{ uri: community.avatar_url }}
                                style={styles.avatar}
                                onError={() => setFailedAvatar(community.avatar_url ?? null)}
                            />
                        ) : (
                            <View style={[styles.avatar, styles.avatarPlaceholder]}>
                                <Text style={styles.avatarInitial}>
                                    {community.name?.charAt(0).toUpperCase() ?? '?'}
                                </Text>
                            </View>
                        )}
                    </View>

                    <Text style={styles.title}>{community.name}</Text>

                    <View style={styles.metaRow}>
                        <VisibilityBadge
                            visibility={community.visibility}
                            size="sm"
                        />
                        {viewer?.role_key ? (
                            <RoleBadge role={viewer.role_key} size="sm" />
                        ) : null}
                    </View>

                    {community.description ? (
                        <Text style={styles.description}>
                            {community.description}
                        </Text>
                    ) : (
                        <Text style={styles.descriptionEmpty}>
                            {t('community.noDescription')}
                        </Text>
                    )}

                    <View style={styles.actionContainer}>
                        {viewer?.is_member ? (
                            <>
                                {canManage && (
                                    <Button
                                        title={t('community.manage')}
                                        icon="settings-outline"
                                        onPress={() => router.push(`/community/${slug}/admin` as any)}
                                    />
                                )}
                                {!viewer?.is_owner && (
                                    <Button
                                        title={t('community.leave')}
                                        variant="danger"
                                        size="medium"
                                        onPress={handleLeave}
                                        loading={leave.isPending}
                                        disabled={actionLoading}
                                    />
                                )}
                            </>
                        ) : viewer?.membership_verification === 'pending_verification' ? (
                            <Notice
                                kind="warning"
                                title={t('community.verificationPendingTitle')}
                                message={t('community.verificationPendingMessage')}
                            />
                        ) : viewer?.membership_verification === 'rejected' ? (
                            <Notice kind="negative" message={t('community.verificationRejectedMessage')} />
                        ) : viewer?.pending_join_request?.status === 'pending' ? (
                            <Button title={t('community.cancelRequest')} variant="secondary" loading={actionLoading}
                                onPress={() => Alert.alert(t('community.cancelRequest'), t('community.cancelRequestMessage'), [
                                    { text: t('common.back'), style: 'cancel' },
                                    { text: t('community.cancelRequest'), style: 'destructive', onPress: () => cancelRequest.mutate(viewer.pending_join_request!.id, {
                                        onError: () => Alert.alert(t('community.errorTitle'), t('community.cancelRequestError')),
                                    }) },
                                ])} />
                        ) : (
                            <Button
                                title={
                                    community.visibility === 'public_request'
                                        ? t('community.join')
                                        : t('community.requestJoin')
                                }
                                icon={
                                    community.visibility === 'public_request'
                                        ? 'person-add-outline'
                                        : 'mail-outline'
                                }
                                onPress={handleJoin}
                                loading={actionLoading}
                            />
                        )}
                    </View>

                    <ListItem
                        leading="people-outline"
                        title={t('community.members', { count: community.member_count ?? 0 })}
                        onPress={() => router.push(`/community/${slug}/members`)}
                        style={styles.membersRow}
                    />

                    <View style={styles.section}>
                        <SectionHeader
                            title={t('community.upcomingEvents')}
                            actionLabel={canCreateEvents ? t('community.create') : undefined}
                            onAction={() => router.push(`/community/${slug}/events/new` as any)}
                        />
                        {eventsQuery.isLoading ? (
                            <ActivityIndicator color={c.brand} />
                        ) : events.length === 0 ? (
                            <View style={styles.emptyEvents}>
                                <Icon
                                    name="calendar-outline"
                                    size={24}
                                    color={c.textPrimary}
                                />
                                <Text style={styles.emptyEventsText}>
                                    {t('community.noEvents')}
                                </Text>
                            </View>
                        ) : (
                            events.map((event: CommunityEvent) => (
                                <TouchableOpacity
                                    key={event.id}
                                    style={styles.eventCard}
                                    onPress={() => router.push(`/event/${event.slug}`)}
                                    activeOpacity={0.6}
                                >
                                    <View style={styles.eventDateBox}>
                                        <Text style={styles.eventMonthText}>
                                            {getEventMonth(event.starts_at)}
                                        </Text>
                                        <Text style={styles.eventDayText}>
                                            {getEventDay(event.starts_at)}
                                        </Text>
                                    </View>
                                    <View style={styles.eventBody}>
                                        {event.status === 'draft' ? (
                                            <Badge label={t('community.draft')} style={styles.statusBadge} />
                                        ) : event.status === 'cancelled' ? (
                                            <Badge label={t('community.cancelled')} variant="error" style={styles.statusBadge} />
                                        ) : null}
                                        <Text
                                            style={styles.eventTitle}
                                            numberOfLines={1}
                                        >
                                            {event.title}
                                        </Text>
                                        <View style={styles.eventMetaRow}>
                                            <Text style={styles.eventMetaText}>
                                                <Icon
                                                    name="time-outline"
                                                    size={12}
                                                    color={c.textSecondary}
                                                />{' '}
                                                {getEventTime(event.starts_at)}
                                            </Text>
                                            {event.location?.name ? (
                                                <Text
                                                    style={[styles.eventMetaText, { flex: 1 }]}
                                                    numberOfLines={1}
                                                >
                                                    <Icon
                                                        name="location-outline"
                                                        size={12}
                                                        color={c.textSecondary}
                                                    />{' '}
                                                    {event.location.name}
                                                </Text>
                                            ) : null}
                                        </View>
                                    </View>
                                    {event.viewer?.can_edit ? (
                                        <IconButton
                                            icon="create-outline"
                                            size={36}
                                            accessibilityLabel={t('common.edit')}
                                            onPress={() =>
                                                router.push(
                                                    `/community/${slug}/events/new?event=${event.slug}` as any,
                                                )
                                            }
                                        />
                                    ) : null}
                                </TouchableOpacity>
                            ))
                        )}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    scroll: { paddingBottom: spacing['4xl'] },
    centered: {
        flex: 1,
        backgroundColor: c.background,
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing.xl,
        gap: spacing.lg,
    },
    errorText: {
        ...textStyles.paragraphMedium,
        color: c.textSecondary,
        textAlign: 'center',
    },
    cover: {
        height: 200,
        width: '100%',
        backgroundColor: c.brand,
    },
    coverImage: { width: '100%', height: '100%' },
    coverPlaceholder: { width: '100%', height: '100%', backgroundColor: c.brand },
    headerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingHorizontal: spacing.screen,
        paddingTop: spacing.sm,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    headerActions: { flexDirection: 'row', gap: spacing.sm },
    iconButtonSpacer: { width: 40, height: 40 },
    body: {
        paddingHorizontal: spacing.screen,
    },
    avatarContainer: {
        marginTop: -40,
        marginBottom: spacing.md,
        padding: 4,
        backgroundColor: c.background,
        borderRadius: radii.lg,
        alignSelf: 'flex-start',
    },
    avatar: { width: 80, height: 80, borderRadius: radii.md },
    avatarPlaceholder: {
        backgroundColor: c.brandSubtleStrong,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: { ...textStyles.headingMedium, color: c.brandStrong },
    title: {
        ...textStyles.headingLarge,
        color: c.textPrimary,
        marginBottom: spacing.md,
    },
    metaRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginBottom: spacing.lg,
    },
    description: {
        ...textStyles.paragraphMedium,
        color: c.textPrimary,
        marginBottom: spacing.xl,
    },
    descriptionEmpty: {
        ...textStyles.paragraphMedium,
        color: c.textMuted,
        marginBottom: spacing.xl,
    },
    actionContainer: { gap: spacing.sm, marginBottom: spacing.sm },
    membersRow: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    section: {},
    statusBadge: { marginBottom: spacing.xs },
    emptyEvents: {
        backgroundColor: c.surfaceMuted,
        borderRadius: radii.md,
        padding: spacing.lg,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
    },
    emptyEventsText: { ...textStyles.paragraphSmall, color: c.textPrimary, flex: 1 },
    // A Base list row: date tile, copy, trailing control, hairline beneath.
    eventCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.lg,
        paddingVertical: spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    eventDateBox: {
        backgroundColor: c.surfaceMuted,
        width: 52,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radii.sm,
    },
    eventMonthText: {
        ...textStyles.labelXSmall,
        color: c.brand,
        letterSpacing: 0.5,
    },
    eventDayText: {
        ...textStyles.headingXSmall,
        color: c.textPrimary,
    },
    eventBody: { flex: 1 },
    eventTitle: { ...textStyles.labelMedium, color: c.textPrimary },
    eventMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        marginTop: spacing.xs,
    },
    eventMetaText: {
        ...textStyles.paragraphSmall,
        color: c.textSecondary,
    },
});
