import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ListItem, Sheet } from '../ui';
import { memberSentence } from './MemberRow';
import { roleLabel } from '../../utils/labels';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import type { CommunityMember, CommunityRoleKey } from '../../types';

const ROLES: CommunityRoleKey[] = ['member', 'moderator', 'admin'];
const ROLE_HINTS: Record<string, string> = {
    member: 'members.roleHint_member',
    moderator: 'members.roleHint_moderator',
    admin: 'members.roleHint_admin',
};

/**
 * What the viewer can do with one member, as rows: change role, transfer
 * ownership, ban or unban, remove. The caller decides which apply; the
 * sheet only draws them.
 */
export function MemberActionsSheet({
    member,
    name,
    onClose,
    disabled,
    canManageRoles,
    canTransfer,
    canBanThis,
    canRemove,
    onChangeRole,
    onToggleBan,
    onRemove,
    onTransfer,
}: {
    member: CommunityMember | null;
    name: string;
    onClose: () => void;
    disabled: boolean;
    canManageRoles: boolean;
    canTransfer: boolean;
    canBanThis: boolean;
    canRemove: boolean;
    onChangeRole: (member: CommunityMember, role: CommunityRoleKey) => void;
    onToggleBan: (member: CommunityMember) => void;
    onRemove: (member: CommunityMember) => void;
    onTransfer: (member: CommunityMember) => void;
}) {
    const { t } = useTranslation();
    const styles = useThemedStyles(makeStyles);

    return (
        <Sheet visible={!!member} onClose={onClose} title={name || undefined}>
            {member ? (
                <View style={styles.body}>
                    <Text style={styles.sentence}>
                        {[
                            member.user?.username ? `@${member.user.username}` : null,
                            t('members.isRole', { role: roleLabel(member.role_key).toLowerCase() }),
                            memberSentence(member, t),
                        ]
                            .filter(Boolean)
                            .join(' ')}
                    </Text>

                    {canManageRoles
                        ? ROLES.filter((r) => r !== member.role_key).map((r) => (
                              <ListItem
                                  key={r}
                                  leading={r === 'member' ? 'person-outline' : 'shield-checkmark-outline'}
                                  title={t('members.makeRole', { role: roleLabel(r).toLowerCase() })}
                                  description={ROLE_HINTS[r] ? t(ROLE_HINTS[r]) : undefined}
                                  onPress={() => onChangeRole(member, r)}
                                  disabled={disabled}
                                  trailing={<View />}
                                  divider
                              />
                          ))
                        : null}

                    {canTransfer && member.status === 'active' && member.verification_status === 'approved' ? (
                        <ListItem
                            leading="swap-horizontal-outline"
                            title={t('members.transfer')}
                            description={t('members.transferHint')}
                            onPress={() => onTransfer(member)}
                            disabled={disabled}
                            trailing={<View />}
                            divider
                        />
                    ) : null}

                    {canBanThis ? (
                        <ListItem
                            leading={member.status === 'banned' ? 'lock-open-outline' : 'ban-outline'}
                            title={member.status === 'banned' ? t('members.unban') : t('members.ban')}
                            description={member.status === 'banned' ? t('members.unbanHint') : t('members.banHint')}
                            destructive={member.status !== 'banned'}
                            onPress={() => onToggleBan(member)}
                            disabled={disabled}
                            trailing={<View />}
                            divider
                        />
                    ) : null}

                    {canRemove && member.status !== 'removed' ? (
                        <ListItem
                            leading="person-remove-outline"
                            title={t('members.remove')}
                            description={t('members.removeHint')}
                            destructive
                            onPress={() => onRemove(member)}
                            disabled={disabled}
                            trailing={<View />}
                        />
                    ) : null}
                </View>
            ) : null}
        </Sheet>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        body: { paddingBottom: spacing.lg },
        sentence: { ...textStyles.paragraphSmall, color: c.textSecondary, marginBottom: spacing.sm },
    });
