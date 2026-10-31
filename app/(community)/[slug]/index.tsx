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
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { VisibilityBadge } from '../../../components/VisibilityBadge';
import { RoleBadge } from '../../../components/RoleBadge';
import {
    useCommunity,
    useCommunityEvents,
    useLeaveCommunity,
} from '../../../hooks/useCommunity';
import i18n from '../../../i18n';
import type { CommunityEvent } from '../../../types';
import { useThemedStyles } from '../../../hooks/useThemedStyles';
import { useTheme } from '../../../hooks/useTheme';
import type { ThemeTokens } from '../../../theme';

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
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const { t } = useTranslation();
    const { slug, requestSent } = useLocalSearchParams<{ slug: string; requestSent?: string }>();
    const [refreshing, setRefreshing] = useState(false);
    const requestAlertShownRef = useRef(false);

    const communityQuery = useCommunity(slug);
    const eventsQuery = useCommunityEvents(slug);

    const leave = useLeaveCommunity(slug ?? '');

    useEffect(() => {
        if (requestSent === '1' && !requestAlertShownRef.current) {
            requestAlertShownRef.current = true;
            Alert.alert(
                t('community.requestSentTitle'),
                t('community.requestSentMessage'),
            );
        }
    }, [requestSent, t]);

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
        !!viewer?.can_edit;
    const canCreateEvents = !!viewer?.can_create_events;

    const handleJoin = async () => {
        if (!community) return;
        if (community.visibility === 'public_request') {
            router.push(`/(community)/${slug}/join` as any);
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
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.errorAction}
                >
                    <Text style={styles.errorActionText}>{t('common.back')}</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const actionLoading = leave.isPending;
    const events = eventsQuery.data ?? [];

    return (
        <View style={styles.container}>
            <ScrollView
                contentContainerStyle={styles.scroll}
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
                        <TouchableOpacity
                            style={styles.iconButton}
                            onPress={() => router.back()}
                            accessibilityLabel={t('common.back')}
                        >
                            <Ionicons name="arrow-back" size={22} color={c.onBrand} />
                        </TouchableOpacity>
                        {canEdit ? (
                            <TouchableOpacity
                                style={styles.iconButton}
                                onPress={() => router.push(`/(community)/${slug}/edit`)}
                                accessibilityLabel={t('common.edit')}
                            >
                                <Ionicons
                                    name="create-outline"
                                    size={22}
                                    color={c.onBrand}
                                />
                            </TouchableOpacity>
                        ) : (
                            <View style={styles.iconButtonSpacer} />
                        )}
                    </SafeAreaView>
                </View>

                <View style={styles.body}>
                    <View style={styles.avatarContainer}>
                        {community.avatar_url ? (
                            <Image
                                source={{ uri: community.avatar_url }}
                                style={styles.avatar}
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

                    <TouchableOpacity
                        style={styles.membersRow}
                        onPress={() =>
                            router.push(`/(community)/${slug}/members`)
                        }
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="people"
                            size={16}
                            color={c.brand}
                            style={{ marginRight: 6 }}
                        />
                        <Text style={styles.membersText}>
                            {t('community.members', { count: community.member_count ?? 0 })}
                        </Text>
                        <Ionicons
                            name="chevron-forward"
                            size={14}
                            color={c.textSecondary}
                            style={{ marginLeft: 6 }}
                        />
                    </TouchableOpacity>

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
                                    <TouchableOpacity
                                        style={[styles.actionButton, styles.adminButton]}
                                        onPress={() => router.push(`/(community)/${slug}/admin` as any)}
                                        activeOpacity={0.8}
                                    >
                                        <Ionicons
                                            name="settings-outline"
                                            size={20}
                                            color={c.onAction}
                                            style={{ marginRight: 8 }}
                                        />
                                        <Text style={styles.adminButtonText}>
                                            {t('community.manage')}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                                {!viewer?.is_owner && (
                                    <TouchableOpacity
                                        style={[styles.actionButton, styles.leaveButton]}
                                        onPress={handleLeave}
                                        disabled={actionLoading}
                                    >
                                        {leave.isPending ? (
                                            <ActivityIndicator color={c.dangerText} />
                                        ) : (
                                            <Text style={styles.leaveButtonText}>
                                                {t('community.leave')}
                                            </Text>
                                        )}
                                    </TouchableOpacity>
                                )}
                            </>
                        ) : (
                            <TouchableOpacity
                                style={[styles.actionButton, styles.joinButton]}
                                onPress={handleJoin}
                                disabled={actionLoading}
                                activeOpacity={0.85}
                            >
                                {actionLoading ? (
                                    <ActivityIndicator color={c.onAction} />
                                ) : (
                                    <>
                                        <Ionicons
                                            name={
                                                community.visibility === 'public_request'
                                                    ? 'person-add-outline'
                                                    : 'mail-outline'
                                            }
                                            size={20}
                                            color={c.onAction}
                                            style={{ marginRight: 8 }}
                                        />
                                        <Text style={styles.joinButtonText}>
                                            {community.visibility === 'public_request'
                                                ? t('community.join')
                                                : t('community.requestJoin')}
                                        </Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        )}
                    </View>

                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>{t('community.upcomingEvents')}</Text>
                            {canCreateEvents ? (
                                <TouchableOpacity
                                    style={styles.createEventButton}
                                    onPress={() =>
                                        router.push(`/(community)/${slug}/events/new` as any)
                                    }
                                    activeOpacity={0.8}
                                >
                                    <Ionicons name="add" size={18} color={c.onBrand} />
                                    <Text style={styles.createEventText}>{t('community.create')}</Text>
                                </TouchableOpacity>
                            ) : null}
                        </View>
                        {eventsQuery.isLoading ? (
                            <ActivityIndicator color={c.brand} />
                        ) : events.length === 0 ? (
                            <View style={styles.emptyEvents}>
                                <Ionicons
                                    name="calendar-outline"
                                    size={28}
                                    color={c.textSecondary}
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
                                    onPress={() => router.push(`/(event)/${event.slug}`)}
                                    activeOpacity={0.7}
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
                                            <View style={styles.draftBadge}>
                                                <Ionicons name="create-outline" size={11} color={c.textSecondary} />
                                                <Text style={styles.draftBadgeText}>{t('community.draft')}</Text>
                                            </View>
                                        ) : event.status === 'cancelled' ? (
                                            <View style={styles.cancelledBadge}>
                                                <Text style={styles.cancelledBadgeText}>{t('community.cancelled')}</Text>
                                            </View>
                                        ) : null}
                                        <Text
                                            style={styles.eventTitle}
                                            numberOfLines={1}
                                        >
                                            {event.title}
                                        </Text>
                                        <View style={styles.eventMetaRow}>
                                            <Text style={styles.eventMetaText}>
                                                <Ionicons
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
                                                    <Ionicons
                                                        name="location-outline"
                                                        size={12}
                                                        color={c.textSecondary}
                                                    />{' '}
                                                    {event.location.name}
                                                </Text>
                                            ) : null}
                                        </View>
                                    </View>
                                    {canCreateEvents ? (
                                        <TouchableOpacity
                                            style={styles.eventEditButton}
                                            onPress={() =>
                                                router.push(
                                                    `/(community)/${slug}/events/new?event=${event.slug}` as any,
                                                )
                                            }
                                            hitSlop={8}
                                        >
                                            <Ionicons name="create-outline" size={18} color={c.brand} />
                                        </TouchableOpacity>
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
    scroll: { paddingBottom: 80 },
    centered: {
        flex: 1,
        backgroundColor: c.background,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    errorText: {
        fontSize: 16,
        color: c.textSecondary,
        marginBottom: 16,
        textAlign: 'center',
    },
    errorAction: {
        backgroundColor: c.brand,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 12,
    },
    errorActionText: { color: c.onBrand, fontWeight: '700' },
    cover: {
        height: 220,
        width: '100%',
        backgroundColor: c.brand,
        position: 'relative',
    },
    coverImage: { width: '100%', height: '100%', opacity: 0.85 },
    coverPlaceholder: { width: '100%', height: '100%', backgroundColor: c.brand },
    headerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: c.overlayOnImage,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconButtonSpacer: { width: 40, height: 40 },
    body: {
        backgroundColor: c.background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        marginTop: -28,
        paddingHorizontal: 24,
        paddingTop: 24,
        paddingBottom: 24,
    },
    avatarContainer: {
        marginTop: -68,
        marginBottom: 12,
        padding: 4,
        backgroundColor: c.background,
        borderRadius: 999,
        alignSelf: 'flex-start',
    },
    avatar: { width: 84, height: 84, borderRadius: 42 },
    avatarPlaceholder: {
        backgroundColor: c.highlight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: { color: c.brand, fontWeight: 'bold', fontSize: 32 },
    title: {
        fontSize: 26,
        fontWeight: 'bold',
        color: c.textPrimary,
        marginBottom: 10,
    },
    metaRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginBottom: 16,
    },
    membersRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    membersText: { color: c.textPrimary, fontWeight: '600', fontSize: 14 },
    description: {
        fontSize: 15,
        color: c.textPrimary,
        lineHeight: 23,
        marginBottom: 24,
    },
    descriptionEmpty: {
        fontSize: 15,
        color: c.textSecondary,
        fontStyle: 'italic',
        marginBottom: 24,
    },
    actionContainer: { gap: 12, marginBottom: 32 },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        borderRadius: 16,
    },
    joinButton: {
        backgroundColor: c.action,
        shadowColor: c.action,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    joinButtonText: { color: c.onAction, fontSize: 17, fontWeight: 'bold' },
    leaveButton: {
        backgroundColor: c.dangerSubtle,
        borderWidth: 1,
        borderColor: c.danger,
    },
    leaveButtonText: { color: c.dangerText, fontSize: 16, fontWeight: '600' },
    adminButton: {
        backgroundColor: c.brand,
        shadowColor: c.brand,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 5,
    },
    adminButtonText: { color: c.onBrand, fontSize: 17, fontWeight: 'bold' },
    section: { marginBottom: 8 },
    sectionHeader: {
        marginBottom: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: c.textPrimary,
        letterSpacing: 0.3,
    },
    createEventButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: c.highlight,
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: 999,
    },
    createEventText: { color: c.onHighlight, fontWeight: '700', fontSize: 13 },
    eventEditButton: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.brandSubtle,
    },
    draftBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        alignSelf: 'flex-start',
        backgroundColor: c.surfaceMuted,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        marginBottom: 4,
    },
    draftBadgeText: { fontSize: 10, fontWeight: '700', color: c.textSecondary, letterSpacing: 0.3 },
    cancelledBadge: {
        alignSelf: 'flex-start',
        backgroundColor: c.dangerSubtle,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        marginBottom: 4,
    },
    cancelledBadgeText: { fontSize: 10, fontWeight: '700', color: c.dangerText, letterSpacing: 0.3 },
    emptyEvents: {
        alignItems: 'center',
        paddingVertical: 24,
        gap: 8,
    },
    emptyEventsText: { color: c.textSecondary, fontSize: 14 },
    eventCard: {
        backgroundColor: c.surface,
        borderRadius: 14,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: c.border,
    },
    eventDateBox: {
        backgroundColor: c.brandSubtle,
        width: 52,
        height: 56,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        marginRight: 14,
    },
    eventMonthText: {
        color: c.brand,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1,
    },
    eventDayText: {
        color: c.textPrimary,
        fontSize: 18,
        fontWeight: '800',
        marginTop: 2,
    },
    eventBody: { flex: 1 },
    eventTitle: { color: c.textPrimary, fontWeight: '700', fontSize: 15 },
    eventMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginTop: 4,
    },
    eventMetaText: {
        color: c.textSecondary,
        fontSize: 12,
        flexDirection: 'row',
        alignItems: 'center',
    },
});
