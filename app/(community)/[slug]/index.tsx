import React, { useCallback, useState } from 'react';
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
import { COLORS } from '../../../constants/Colors';
import { VisibilityBadge } from '../../../components/VisibilityBadge';
import { RoleBadge } from '../../../components/RoleBadge';
import {
    useCommunity,
    useCommunityEvents,
    useJoinCommunity,
    useLeaveCommunity,
    useRequestJoinCommunity,
} from '../../../hooks/useCommunity';
import type { CommunityEvent } from '../../../types';

function formatEventDate(value: string | null | undefined) {
    if (!value) {
        return '';
    }
    const date = new Date(value);
    return date.toLocaleDateString('es-CO', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function CommunityDetailScreen() {
    const router = useRouter();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const [refreshing, setRefreshing] = useState(false);

    const communityQuery = useCommunity(slug);
    const eventsQuery = useCommunityEvents(slug);

    const join = useJoinCommunity(slug ?? '');
    const requestJoin = useRequestJoinCommunity(slug ?? '');
    const leave = useLeaveCommunity(slug ?? '');

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await Promise.all([communityQuery.refetch(), eventsQuery.refetch()]);
        setRefreshing(false);
    }, [communityQuery, eventsQuery]);

    const community = communityQuery.data;
    const viewer = community?.viewer;
    const canEdit = !!viewer?.is_owner; // owner-gated until backend exposes can_edit

    const handleJoin = async () => {
        if (!community) return;
        try {
            if (community.visibility === 'public_request') {
                await join.mutateAsync();
                Alert.alert('¡Bienvenido!', 'Te uniste a la comunidad.');
            } else {
                await requestJoin.mutateAsync();
                Alert.alert(
                    'Solicitud enviada',
                    'Te avisaremos cuando un admin la apruebe.',
                );
            }
        } catch (error: any) {
            Alert.alert(
                'Error',
                error?.response?.data?.message ?? 'No se pudo completar la acción.',
            );
        }
    };

    const handleLeave = () => {
        Alert.alert(
            'Abandonar comunidad',
            '¿Estás seguro de que quieres salir?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Salir',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await leave.mutateAsync();
                        } catch (error: any) {
                            Alert.alert(
                                'Error',
                                error?.response?.data?.message ??
                                    'No se pudo abandonar la comunidad.',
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
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    if (!community) {
        return (
            <View style={styles.centered}>
                <Text style={styles.errorText}>
                    No se pudo cargar la comunidad.
                </Text>
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.errorAction}
                >
                    <Text style={styles.errorActionText}>Volver</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const actionLoading = join.isPending || requestJoin.isPending || leave.isPending;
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
                        colors={[COLORS.primary]}
                        tintColor={COLORS.primary}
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
                            accessibilityLabel="Volver"
                        >
                            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
                        </TouchableOpacity>
                        {canEdit ? (
                            <TouchableOpacity
                                style={styles.iconButton}
                                onPress={() => router.push(`/(community)/${slug}/edit`)}
                                accessibilityLabel="Editar"
                            >
                                <Ionicons
                                    name="create-outline"
                                    size={22}
                                    color={COLORS.white}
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
                            color={COLORS.primary}
                            style={{ marginRight: 6 }}
                        />
                        <Text style={styles.membersText}>
                            {community.member_count ?? 0}{' '}
                            {(community.member_count ?? 0) === 1
                                ? 'miembro'
                                : 'miembros'}
                        </Text>
                        <Ionicons
                            name="chevron-forward"
                            size={14}
                            color={COLORS.gray}
                            style={{ marginLeft: 6 }}
                        />
                    </TouchableOpacity>

                    {community.description ? (
                        <Text style={styles.description}>
                            {community.description}
                        </Text>
                    ) : (
                        <Text style={styles.descriptionEmpty}>
                            Esta comunidad aún no tiene descripción.
                        </Text>
                    )}

                    <View style={styles.actionContainer}>
                        {viewer?.is_owner ? (
                            <View style={styles.ownerBanner}>
                                <Ionicons
                                    name="star"
                                    size={16}
                                    color={COLORS.secondary}
                                />
                                <Text style={styles.ownerBannerText}>
                                    Eres el creador
                                </Text>
                            </View>
                        ) : viewer?.is_member ? (
                            <>
                                <View style={styles.memberBanner}>
                                    <Ionicons
                                        name="checkmark-circle"
                                        size={18}
                                        color={COLORS.success}
                                    />
                                    <Text style={styles.memberBannerText}>
                                        Eres miembro
                                    </Text>
                                </View>
                                <TouchableOpacity
                                    style={[styles.actionButton, styles.leaveButton]}
                                    onPress={handleLeave}
                                    disabled={actionLoading}
                                >
                                    {leave.isPending ? (
                                        <ActivityIndicator color={COLORS.primary} />
                                    ) : (
                                        <Text style={styles.leaveButtonText}>
                                            Abandonar
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </>
                        ) : (
                            <TouchableOpacity
                                style={[styles.actionButton, styles.joinButton]}
                                onPress={handleJoin}
                                disabled={actionLoading}
                                activeOpacity={0.85}
                            >
                                {actionLoading ? (
                                    <ActivityIndicator color={COLORS.white} />
                                ) : (
                                    <>
                                        <Ionicons
                                            name={
                                                community.visibility === 'public_request'
                                                    ? 'person-add-outline'
                                                    : 'mail-outline'
                                            }
                                            size={20}
                                            color={COLORS.white}
                                            style={{ marginRight: 8 }}
                                        />
                                        <Text style={styles.joinButtonText}>
                                            {community.visibility === 'public_request'
                                                ? 'Unirse'
                                                : 'Solicitar unirse'}
                                        </Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        )}
                    </View>

                    {viewer?.is_owner ? (
                        <TouchableOpacity
                            style={styles.adminRow}
                            onPress={() =>
                                router.push(`/(community)/${slug}/admin/field-requirements` as any)
                            }
                            activeOpacity={0.7}
                        >
                            <Ionicons name="options-outline" size={18} color={COLORS.primary} />
                            <Text style={styles.adminRowText}>Campos requeridos de la comunidad</Text>
                            <Ionicons name="chevron-forward" size={18} color={COLORS.gray} />
                        </TouchableOpacity>
                    ) : null}

                    <View style={styles.section}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>Próximos eventos</Text>
                            {viewer?.is_owner ? (
                                <TouchableOpacity
                                    style={styles.createEventButton}
                                    onPress={() =>
                                        router.push(`/(community)/${slug}/events/new` as any)
                                    }
                                    activeOpacity={0.8}
                                >
                                    <Ionicons name="add" size={18} color={COLORS.white} />
                                    <Text style={styles.createEventText}>Crear</Text>
                                </TouchableOpacity>
                            ) : null}
                        </View>
                        {eventsQuery.isLoading ? (
                            <ActivityIndicator color={COLORS.primary} />
                        ) : events.length === 0 ? (
                            <View style={styles.emptyEvents}>
                                <Ionicons
                                    name="calendar-outline"
                                    size={28}
                                    color={COLORS.gray}
                                />
                                <Text style={styles.emptyEventsText}>
                                    Aún no hay eventos programados.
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
                                        <Text style={styles.eventDateText}>
                                            {formatEventDate(event.starts_at)}
                                        </Text>
                                    </View>
                                    <View style={styles.eventBody}>
                                        {event.status === 'draft' ? (
                                            <View style={styles.draftBadge}>
                                                <Ionicons name="create-outline" size={11} color={COLORS.gray} />
                                                <Text style={styles.draftBadgeText}>Borrador</Text>
                                            </View>
                                        ) : event.status === 'cancelled' ? (
                                            <View style={styles.cancelledBadge}>
                                                <Text style={styles.cancelledBadgeText}>Cancelado</Text>
                                            </View>
                                        ) : null}
                                        <Text
                                            style={styles.eventTitle}
                                            numberOfLines={1}
                                        >
                                            {event.title}
                                        </Text>
                                        {event.location?.name ? (
                                            <Text
                                                style={styles.eventLocation}
                                                numberOfLines={1}
                                            >
                                                <Ionicons
                                                    name="location-outline"
                                                    size={12}
                                                    color={COLORS.gray}
                                                />{' '}
                                                {event.location.name}
                                            </Text>
                                        ) : null}
                                    </View>
                                    {viewer?.is_owner ? (
                                        <TouchableOpacity
                                            style={styles.eventEditButton}
                                            onPress={() =>
                                                router.push(
                                                    `/(community)/${slug}/events/new?event=${event.slug}` as any,
                                                )
                                            }
                                            hitSlop={8}
                                        >
                                            <Ionicons name="create-outline" size={18} color={COLORS.primary} />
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

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    scroll: { paddingBottom: 80 },
    centered: {
        flex: 1,
        backgroundColor: COLORS.background,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    errorText: {
        fontSize: 16,
        color: COLORS.gray,
        marginBottom: 16,
        textAlign: 'center',
    },
    errorAction: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 12,
    },
    errorActionText: { color: COLORS.white, fontWeight: '700' },
    cover: {
        height: 220,
        width: '100%',
        backgroundColor: COLORS.primary,
        position: 'relative',
    },
    coverImage: { width: '100%', height: '100%', opacity: 0.85 },
    coverPlaceholder: { width: '100%', height: '100%', backgroundColor: COLORS.primary },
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
        backgroundColor: 'rgba(0,0,0,0.3)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconButtonSpacer: { width: 40, height: 40 },
    body: {
        backgroundColor: COLORS.background,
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
        backgroundColor: COLORS.background,
        borderRadius: 999,
        alignSelf: 'flex-start',
    },
    avatar: { width: 84, height: 84, borderRadius: 42 },
    avatarPlaceholder: {
        backgroundColor: COLORS.secondary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: { color: COLORS.primary, fontWeight: 'bold', fontSize: 32 },
    title: {
        fontSize: 26,
        fontWeight: 'bold',
        color: COLORS.primary,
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
    membersText: { color: COLORS.text, fontWeight: '600', fontSize: 14 },
    description: {
        fontSize: 15,
        color: COLORS.text,
        lineHeight: 23,
        marginBottom: 24,
    },
    descriptionEmpty: {
        fontSize: 15,
        color: COLORS.gray,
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
        backgroundColor: COLORS.accent,
        shadowColor: COLORS.accent,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    joinButtonText: { color: COLORS.white, fontSize: 17, fontWeight: 'bold' },
    leaveButton: {
        backgroundColor: 'rgba(107, 76, 154, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(107, 76, 154, 0.3)',
    },
    leaveButtonText: { color: COLORS.primary, fontSize: 16, fontWeight: '700' },
    memberBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(90, 140, 111, 0.12)',
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 14,
        gap: 8,
    },
    memberBannerText: {
        color: COLORS.success,
        fontWeight: '700',
        fontSize: 15,
    },
    ownerBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 184, 0, 0.18)',
        borderColor: 'rgba(245, 184, 0, 0.45)',
        borderWidth: 1,
        paddingVertical: 14,
        paddingHorizontal: 18,
        borderRadius: 14,
        gap: 8,
        alignSelf: 'flex-start',
    },
    ownerBannerText: { color: COLORS.text, fontWeight: '700', fontSize: 15 },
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
        color: COLORS.text,
        letterSpacing: 0.3,
    },
    createEventButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: COLORS.secondary,
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: 999,
    },
    createEventText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
    eventEditButton: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(107, 76, 154, 0.08)',
    },
    adminRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: COLORS.white,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 14,
        marginHorizontal: 20,
        marginBottom: 8,
    },
    adminRowText: { flex: 1, color: COLORS.text, fontWeight: '600', fontSize: 14 },
    draftBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(0,0,0,0.06)',
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        marginBottom: 4,
    },
    draftBadgeText: { fontSize: 10, fontWeight: '700', color: COLORS.gray, letterSpacing: 0.3 },
    cancelledBadge: {
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(255, 107, 107, 0.12)',
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        marginBottom: 4,
    },
    cancelledBadgeText: { fontSize: 10, fontWeight: '700', color: '#FF6B6B', letterSpacing: 0.3 },
    emptyEvents: {
        alignItems: 'center',
        paddingVertical: 24,
        gap: 8,
    },
    emptyEventsText: { color: COLORS.gray, fontSize: 14 },
    eventCard: {
        backgroundColor: COLORS.white,
        borderRadius: 14,
        padding: 14,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
    },
    eventDateBox: {
        backgroundColor: 'rgba(107, 76, 154, 0.1)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 10,
        marginRight: 12,
    },
    eventDateText: { color: COLORS.primary, fontWeight: '700', fontSize: 12 },
    eventBody: { flex: 1 },
    eventTitle: { color: COLORS.text, fontWeight: '700', fontSize: 15 },
    eventLocation: { color: COLORS.gray, fontSize: 12, marginTop: 2 },
});
