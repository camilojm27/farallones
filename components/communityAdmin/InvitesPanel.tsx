import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, ConfirmSheet, EmptyState, IconButton, SkeletonRows, useToast } from '../ui';
import { LoadErrorState } from '../LoadErrorState';
import { CreateInviteSheet } from './CreateInviteSheet';
import { apiMessage, dayAndMonth } from './format';
import { useInvites, useRevokeInvite } from '../../hooks/useCommunityAdmin';
import { roleLabel } from '../../utils/labels';
import { inviteUrl } from '../../utils/deepLinks';
import { shareMessage } from '../../utils/share';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import type { CommunityInvite } from '../../types';
import type { TFunction } from 'i18next';

/** The sentence under an invite code: how much it has been used, until when, and for whom. */
export function inviteSentence(invite: CommunityInvite, t: TFunction, now: Date = new Date()): string {
    if (invite.revoked_at) return t('admin.inviteRevoked');
    const parts: string[] = [];
    if (invite.invited_email) parts.push(t('admin.invitePersonal', { email: invite.invited_email }));
    parts.push(
        invite.max_uses
            ? t('admin.usedOf', { count: invite.uses_count, max: invite.max_uses })
            : invite.uses_count === 0
              ? t('admin.usedNever')
              : t('admin.usedTimes', { count: invite.uses_count }),
    );
    if (invite.expires_at) {
        const expired = new Date(invite.expires_at).getTime() < now.getTime();
        parts.push(t(expired ? 'admin.expiredOn' : 'admin.expiresOn', { date: dayAndMonth(invite.expires_at, now) }));
    } else {
        parts.push(t('admin.noExpiry'));
    }
    if (invite.role_on_join && invite.role_on_join !== 'member') {
        parts.push(t('admin.joinsAs', { role: roleLabel(invite.role_on_join).toLowerCase() }));
    }
    return parts.join(' ');
}

/** Invites: the screen's one Alba ("Crear invitación"), then each code as a row. */
export function InvitesPanel({
    slug,
    communityName,
    canRevoke,
}: {
    slug: string;
    communityName: string;
    canRevoke: boolean;
}) {
    const { t } = useTranslation();
    const styles = useThemedStyles(makeStyles);
    const toast = useToast();
    const invitesQuery = useInvites(slug);
    const revoke = useRevokeInvite(slug);
    const [createOpen, setCreateOpen] = useState(false);
    const [revoking, setRevoking] = useState<CommunityInvite | null>(null);
    const invites = invitesQuery.data ?? [];

    const share = (invite: CommunityInvite) =>
        void shareMessage(t('admin.shareMessage', { name: communityName, url: inviteUrl(invite.code), code: invite.code }));

    const confirmRevoke = () => {
        const invite = revoking;
        if (!invite) return;
        setRevoking(null);
        revoke.mutate(invite.id, {
            onSuccess: () => toast.show(t('admin.revokedToast', { code: invite.code })),
            onError: (error) => toast.show(apiMessage(error, t('admin.revokeError'))),
        });
    };

    return (
        <View>
            <Text style={styles.intro}>{t('admin.invitesIntro')}</Text>
            <Button title={t('admin.createInvite')} icon="add" onPress={() => setCreateOpen(true)} />

            <View style={styles.list}>
                {invitesQuery.isLoading ? (
                    <SkeletonRows count={3} leading="none" />
                ) : invitesQuery.isError && !invitesQuery.data ? (
                    <LoadErrorState onRetry={() => void invitesQuery.refetch()} />
                ) : invites.length === 0 ? (
                    <EmptyState title={t('admin.noInvites')} message={t('admin.noInvitesHint')} />
                ) : (
                    invites.map((invite) => (
                        <View key={invite.id} style={styles.row}>
                            <View style={styles.rowText}>
                                <Text style={[styles.code, !!invite.revoked_at && styles.codeOff]} selectable>
                                    {invite.code}
                                </Text>
                                <Text style={styles.sentence}>{inviteSentence(invite, t)}</Text>
                            </View>
                            {!invite.revoked_at ? (
                                <View style={styles.rowActions}>
                                    <IconButton
                                        icon="share-outline"
                                        size={44}
                                        accessibilityLabel={t('admin.shareInvite', { code: invite.code })}
                                        onPress={() => share(invite)}
                                    />
                                    {canRevoke ? (
                                        <IconButton
                                            icon="close"
                                            size={44}
                                            variant="plain"
                                            accessibilityLabel={t('admin.revokeInvite', { code: invite.code })}
                                            disabled={revoke.isPending}
                                            onPress={() => setRevoking(invite)}
                                        />
                                    ) : null}
                                </View>
                            ) : null}
                        </View>
                    ))
                )}
            </View>

            <CreateInviteSheet
                visible={createOpen}
                onClose={() => setCreateOpen(false)}
                slug={slug}
                onCreated={(invite) =>
                    toast.show({
                        message: t('admin.createdToast', { code: invite.code }),
                        actionLabel: t('admin.share'),
                        onAction: () => share(invite),
                    })
                }
            />

            <ConfirmSheet
                visible={!!revoking}
                onClose={() => setRevoking(null)}
                title={t('admin.revokeTitle')}
                message={revoking ? t('admin.revokeMessage', { code: revoking.code }) : ''}
                confirmLabel={t('admin.revoke')}
                confirmVariant="danger"
                onConfirm={confirmRevoke}
            />
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        intro: { ...textStyles.paragraphMedium, color: c.textSecondary, marginBottom: spacing.lg },
        list: { marginTop: spacing.xl },
        row: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingVertical: spacing.lg,
            borderBottomWidth: 1,
            borderBottomColor: c.border,
        },
        rowText: { flex: 1, gap: spacing.xs },
        code: { ...textStyles.labelLarge, letterSpacing: 1, color: c.textPrimary },
        codeOff: { color: c.textSecondary, textDecorationLine: 'line-through' },
        sentence: { ...textStyles.paragraphSmall, color: c.textSecondary },
        rowActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    });
