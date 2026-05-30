import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../constants/Colors';
import { Sheet } from '../../../components/ui';
import { useCommunity } from '../../../hooks/useCommunity';
import {
    useJoinRequests,
    useReviewJoinRequest,
    useInvites,
    useCreateInvite,
    useRevokeInvite,
} from '../../../hooks/useCommunityAdmin';
import type { CommunityInvite, CommunityRoleKey, CreateInvitePayload, JoinRequest } from '../../../types';

type Tab = 'requests' | 'invites' | 'more';

const ROLE_LABELS: Record<string, string> = {
    owner: 'Owner',
    admin: 'Admin',
    moderator: 'Moderador',
    member: 'Miembro',
};

function canManage(roleKey: CommunityRoleKey | null | undefined, isOwner: boolean | undefined): boolean {
    return !!isOwner || roleKey === 'admin' || roleKey === 'moderator';
}

export default function CommunityAdminScreen() {
    const router = useRouter();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const communityQuery = useCommunity(slug);
    const community = communityQuery.data;

    const [tab, setTab] = useState<Tab>('requests');

    const allowed = canManage(community?.viewer?.role_key, community?.viewer?.is_owner);

    if (communityQuery.isLoading || !community) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    if (!allowed) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <Header title="Administrar" onBack={() => router.back()} />
                <View style={styles.centered}>
                    <Ionicons name="lock-closed-outline" size={40} color={COLORS.gray} />
                    <Text style={styles.gateText}>No tienes permisos de administración en esta comunidad.</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <Header title={`Administrar · ${community.name}`} onBack={() => router.back()} />

            <View style={styles.tabBar}>
                <TabButton label="Solicitudes" active={tab === 'requests'} onPress={() => setTab('requests')} />
                <TabButton label="Invitaciones" active={tab === 'invites'} onPress={() => setTab('invites')} />
                <TabButton label="Más" active={tab === 'more'} onPress={() => setTab('more')} />
            </View>

            {tab === 'requests' && <RequestsTab slug={slug} />}
            {tab === 'invites' && <InvitesTab slug={slug} communityName={community.name} />}
            {tab === 'more' && <MoreTab slug={slug} />}
        </SafeAreaView>
    );
}

// ---------------------------------------------------------------------------
// Solicitudes
// ---------------------------------------------------------------------------

function RequestsTab({ slug }: { slug: string }) {
    const requestsQuery = useJoinRequests(slug);
    const review = useReviewJoinRequest(slug);
    const requests = (requestsQuery.data ?? []).filter((r) => r.status === 'pending');

    const handleReject = (req: JoinRequest) => {
        Alert.alert('Rechazar solicitud', '¿Rechazar esta solicitud para unirse?', [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Rechazar',
                style: 'destructive',
                onPress: () => review.mutate({ id: req.id, action: 'reject' }),
            },
        ]);
    };

    if (requestsQuery.isLoading) {
        return <ActivityIndicator color={COLORS.primary} style={{ marginTop: 32 }} />;
    }

    if (requests.length === 0) {
        return (
            <Empty icon="checkmark-done-outline" text="No hay solicitudes pendientes." />
        );
    }

    return (
        <ScrollView contentContainerStyle={styles.tabContent}>
            {requests.map((req) => (
                <View key={req.id} style={styles.card}>
                    <View style={styles.cardHeaderRow}>
                        <Ionicons name="person-add-outline" size={18} color={COLORS.primary} />
                        <Text style={styles.cardTitle}>Usuario #{req.user_id}</Text>
                        <Text style={styles.cardDate}>{new Date(req.created_at).toLocaleDateString('es-CO')}</Text>
                    </View>
                    {req.message ? <Text style={styles.cardMessage}>“{req.message}”</Text> : null}
                    {Object.keys(req.extra_data ?? {}).length > 0 ? (
                        <Text style={styles.cardMeta}>
                            Aportó {Object.keys(req.extra_data).length} dato(s) de perfil.
                        </Text>
                    ) : null}
                    <View style={styles.actionRow}>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.rejectButton]}
                            onPress={() => handleReject(req)}
                            disabled={review.isPending}
                        >
                            <Text style={styles.rejectButtonText}>Rechazar</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionButton, styles.approveButton]}
                            onPress={() => review.mutate({ id: req.id, action: 'approve' })}
                            disabled={review.isPending}
                        >
                            <Text style={styles.approveButtonText}>Aprobar</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ))}
        </ScrollView>
    );
}

// ---------------------------------------------------------------------------
// Invitaciones
// ---------------------------------------------------------------------------

function InvitesTab({ slug, communityName }: { slug: string; communityName: string }) {
    const invitesQuery = useInvites(slug);
    const revoke = useRevokeInvite(slug);
    const [createOpen, setCreateOpen] = useState(false);
    const invites = invitesQuery.data ?? [];

    const shareInvite = async (invite: CommunityInvite) => {
        await Share.share({
            message: `Únete a ${communityName} en Farallones con el código: ${invite.code}`,
        });
    };

    const handleRevoke = (invite: CommunityInvite) => {
        Alert.alert('Revocar invitación', 'El código dejará de funcionar. ¿Continuar?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Revocar', style: 'destructive', onPress: () => revoke.mutate(invite.id) },
        ]);
    };

    return (
        <View style={styles.flex}>
            {invitesQuery.isLoading ? (
                <ActivityIndicator color={COLORS.primary} style={{ marginTop: 32 }} />
            ) : invites.length === 0 ? (
                <Empty icon="mail-outline" text="No hay invitaciones activas." />
            ) : (
                <ScrollView contentContainerStyle={styles.tabContent}>
                    {invites.map((invite) => (
                        <View key={invite.id} style={styles.card}>
                            <View style={styles.cardHeaderRow}>
                                <Text style={styles.inviteCode}>{invite.code}</Text>
                                <View style={styles.rolePill}>
                                    <Text style={styles.rolePillText}>
                                        {ROLE_LABELS[invite.role_on_join] ?? invite.role_on_join}
                                    </Text>
                                </View>
                            </View>
                            <Text style={styles.cardMeta}>
                                {invite.uses_count}
                                {invite.max_uses ? ` / ${invite.max_uses}` : ''} usos
                                {invite.expires_at
                                    ? ` · expira ${new Date(invite.expires_at).toLocaleDateString('es-CO')}`
                                    : ' · sin expiración'}
                            </Text>
                            <View style={styles.actionRow}>
                                <TouchableOpacity
                                    style={[styles.actionButton, styles.shareButton]}
                                    onPress={() => shareInvite(invite)}
                                >
                                    <Ionicons name="share-outline" size={16} color={COLORS.primary} />
                                    <Text style={styles.shareButtonText}>Compartir</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.actionButton, styles.rejectButton]}
                                    onPress={() => handleRevoke(invite)}
                                >
                                    <Text style={styles.rejectButtonText}>Revocar</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}

            <TouchableOpacity style={styles.fab} onPress={() => setCreateOpen(true)} activeOpacity={0.85}>
                <Ionicons name="add" size={22} color={COLORS.white} />
                <Text style={styles.fabText}>Crear invitación</Text>
            </TouchableOpacity>

            <CreateInviteSheet visible={createOpen} onClose={() => setCreateOpen(false)} slug={slug} />
        </View>
    );
}

function CreateInviteSheet({ visible, onClose, slug }: { visible: boolean; onClose: () => void; slug: string }) {
    const create = useCreateInvite(slug);
    const [role, setRole] = useState<CommunityRoleKey>('member');
    const [maxUses, setMaxUses] = useState('');
    const [expiresDays, setExpiresDays] = useState<number | null>(null);

    const reset = () => {
        setRole('member');
        setMaxUses('');
        setExpiresDays(null);
    };

    const handleCreate = async () => {
        const payload: CreateInvitePayload = { role_on_join: role };
        if (maxUses.trim()) {
            const n = parseInt(maxUses, 10);
            if (!n || n < 1) {
                Alert.alert('Usos inválidos', 'Indica un número de usos válido o déjalo en blanco.');
                return;
            }
            payload.max_uses = n;
        }
        if (expiresDays) {
            payload.expires_at = new Date(Date.now() + expiresDays * 86400000).toISOString();
        }
        try {
            await create.mutateAsync(payload);
            reset();
            onClose();
        } catch (err: any) {
            Alert.alert('No se pudo crear', err?.response?.data?.message ?? 'Intenta de nuevo.');
        }
    };

    return (
        <Sheet visible={visible} onClose={onClose} title="Nueva invitación">
            <View style={styles.sheetBody}>
                <Text style={styles.sheetLabel}>Rol al unirse</Text>
                <View style={styles.chipRow}>
                    {(['member', 'moderator', 'admin'] as CommunityRoleKey[]).map((r) => (
                        <TouchableOpacity
                            key={r}
                            style={[styles.chip, role === r && styles.chipActive]}
                            onPress={() => setRole(r)}
                        >
                            <Text style={[styles.chipText, role === r && styles.chipTextActive]}>
                                {ROLE_LABELS[r]}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <Text style={styles.sheetLabel}>Usos máximos (opcional)</Text>
                <TextInput
                    style={styles.input}
                    value={maxUses}
                    onChangeText={setMaxUses}
                    keyboardType="number-pad"
                    placeholder="Ilimitado"
                    placeholderTextColor={COLORS.gray}
                />

                <Text style={styles.sheetLabel}>Expira en</Text>
                <View style={styles.chipRow}>
                    {[
                        { label: 'No expira', value: null },
                        { label: '1 día', value: 1 },
                        { label: '7 días', value: 7 },
                        { label: '30 días', value: 30 },
                    ].map((opt) => (
                        <TouchableOpacity
                            key={opt.label}
                            style={[styles.chip, expiresDays === opt.value && styles.chipActive]}
                            onPress={() => setExpiresDays(opt.value)}
                        >
                            <Text style={[styles.chipText, expiresDays === opt.value && styles.chipTextActive]}>
                                {opt.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity
                    style={styles.createButton}
                    onPress={handleCreate}
                    disabled={create.isPending}
                    activeOpacity={0.85}
                >
                    {create.isPending ? (
                        <ActivityIndicator color={COLORS.white} />
                    ) : (
                        <Text style={styles.createButtonText}>Crear invitación</Text>
                    )}
                </TouchableOpacity>
            </View>
        </Sheet>
    );
}

// ---------------------------------------------------------------------------
// Más
// ---------------------------------------------------------------------------

function MoreTab({ slug }: { slug: string }) {
    const router = useRouter();
    return (
        <ScrollView contentContainerStyle={styles.tabContent}>
            <LinkRow
                icon="people-outline"
                label="Miembros"
                onPress={() => router.push(`/(community)/${slug}/members` as any)}
            />
            <LinkRow
                icon="options-outline"
                label="Campos requeridos"
                onPress={() => router.push(`/(community)/${slug}/admin/field-requirements` as any)}
            />
            <View style={styles.soonCard}>
                <Text style={styles.soonTitle}>Próximamente</Text>
                <Text style={styles.soonText}>
                    Verificaciones de miembros, matriz de permisos por rol y auditoría llegarán en próximas versiones.
                </Text>
            </View>
        </ScrollView>
    );
}

function LinkRow({
    icon,
    label,
    onPress,
}: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
}) {
    return (
        <TouchableOpacity style={styles.linkRow} onPress={onPress} activeOpacity={0.7}>
            <Ionicons name={icon} size={20} color={COLORS.primary} />
            <Text style={styles.linkRowText}>{label}</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.gray} />
        </TouchableOpacity>
    );
}

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

function Header({ title, onBack }: { title: string; onBack: () => void }) {
    return (
        <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={onBack} accessibilityLabel="Volver">
                <Ionicons name="arrow-back" size={22} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle} numberOfLines={1}>
                {title}
            </Text>
            <View style={styles.headerSpacer} />
        </View>
    );
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
    return (
        <TouchableOpacity style={[styles.tab, active && styles.tabActive]} onPress={onPress} activeOpacity={0.8}>
            <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
        </TouchableOpacity>
    );
}

function Empty({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
    return (
        <View style={styles.empty}>
            <Ionicons name={icon} size={32} color={COLORS.gray} />
            <Text style={styles.emptyText}>{text}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    flex: { flex: 1 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
    gateText: { fontSize: 15, color: COLORS.gray, textAlign: 'center', lineHeight: 21 },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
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
    headerSpacer: { width: 40 },
    headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: 'bold', color: COLORS.text },
    tabBar: {
        flexDirection: 'row',
        paddingHorizontal: 4,
        paddingVertical: 4,
        backgroundColor: 'rgba(107, 76, 154, 0.06)',
        borderRadius: 14,
        marginHorizontal: 16,
        marginBottom: 16,
        gap: 4,
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: 'center',
    },
    tabActive: {
        backgroundColor: COLORS.white,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 2,
    },
    tabText: { fontSize: 13, fontWeight: '600', color: COLORS.gray },
    tabTextActive: { color: COLORS.primary, fontWeight: '700' },
    tabContent: { padding: 16, paddingBottom: 120 },
    card: {
        backgroundColor: COLORS.white,
        borderRadius: 14,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
    },
    cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    cardTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: COLORS.text },
    cardDate: { fontSize: 12, color: COLORS.gray },
    cardMessage: { fontSize: 14, color: COLORS.text, fontStyle: 'italic', marginTop: 8 },
    cardMeta: { fontSize: 13, color: COLORS.gray, marginTop: 6 },
    actionRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 11,
        borderRadius: 10,
    },
    approveButton: { backgroundColor: COLORS.primary },
    approveButtonText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
    rejectButton: { backgroundColor: 'rgba(255, 107, 107, 0.12)' },
    rejectButtonText: { color: '#FF6B6B', fontWeight: '700', fontSize: 14 },
    shareButton: { backgroundColor: 'rgba(107, 76, 154, 0.1)' },
    shareButtonText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
    inviteCode: {
        flex: 1,
        fontSize: 18,
        fontWeight: '800',
        color: COLORS.primary,
        letterSpacing: 2,
    },
    rolePill: { backgroundColor: 'rgba(107, 76, 154, 0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
    rolePillText: { fontSize: 12, color: COLORS.primary, fontWeight: '700' },
    fab: {
        position: 'absolute',
        bottom: 24,
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: COLORS.secondary,
        paddingVertical: 14,
        paddingHorizontal: 22,
        borderRadius: 999,
        shadowColor: COLORS.secondary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    fabText: { color: COLORS.white, fontWeight: 'bold', fontSize: 15 },
    sheetBody: { paddingHorizontal: 20, paddingTop: 12 },
    sheetLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 14, marginBottom: 8 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        paddingVertical: 9,
        paddingHorizontal: 14,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
        backgroundColor: COLORS.white,
    },
    chipActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(107, 76, 154, 0.08)' },
    chipText: { fontSize: 13, color: COLORS.gray, fontWeight: '600' },
    chipTextActive: { color: COLORS.primary },
    input: {
        backgroundColor: COLORS.white,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 12,
        fontSize: 14,
        color: COLORS.text,
    },
    createButton: {
        marginTop: 22,
        backgroundColor: COLORS.secondary,
        paddingVertical: 15,
        borderRadius: 14,
        alignItems: 'center',
    },
    createButtonText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
    linkRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: COLORS.white,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 16,
        marginBottom: 12,
    },
    linkRowText: { flex: 1, fontSize: 15, fontWeight: '600', color: COLORS.text },
    soonCard: { backgroundColor: 'rgba(0,0,0,0.04)', borderRadius: 14, padding: 16, marginTop: 4 },
    soonTitle: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
    soonText: { fontSize: 13, color: COLORS.gray, lineHeight: 19 },
    empty: { alignItems: 'center', paddingVertical: 48, gap: 10 },
    emptyText: { fontSize: 14, color: COLORS.gray },
});
