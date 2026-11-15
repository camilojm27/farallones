import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { Avatar } from '../ui';
import { Icon } from '../ui/Icon';
import { RoleBadge } from '../RoleBadge';
import { dayAndMonth } from './format';
import { formatDate } from '../../utils/formatDate';
import { roleLabel } from '../../utils/labels';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { useTheme } from '../../hooks/useTheme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import type { CommunityMember } from '../../types';

/** "Desde marzo de 2025. Le falta verificar sus datos." — what the row says under the name. */
export function memberSentence(member: CommunityMember, t: TFunction, now: Date = new Date()): string {
    const parts: string[] = [];
    if (member.status === 'banned') parts.push(t('members.statusBanned'));
    else if (member.status === 'removed') parts.push(t('members.statusRemoved'));
    else if (member.status === 'left') parts.push(t('members.statusLeft'));
    if (member.joined_at) {
        const joined = new Date(member.joined_at);
        const recent = now.getTime() - joined.getTime() < 60 * 86_400_000;
        parts.push(
            recent
                ? t('members.sinceDay', { date: dayAndMonth(member.joined_at, now) })
                : t('members.sinceMonth', { date: formatDate(member.joined_at, { month: 'long', year: 'numeric' }) }),
        );
    }
    if (member.verification_status === 'pending_verification') parts.push(t('members.pendingSentence'));
    return parts.join(' ');
}

/** A member: round avatar, name, a sentence, and the role as a quiet label. */
export function MemberRow({
    member,
    name,
    manageable,
    onPress,
}: {
    member: CommunityMember;
    name: string;
    manageable: boolean;
    onPress: () => void;
}) {
    const { tokens: c } = useTheme();
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const sentence = memberSentence(member, t);
    const role = roleLabel(member.role_key);

    return (
        <Pressable
            onPress={onPress}
            disabled={!manageable}
            accessibilityRole={manageable ? 'button' : undefined}
            accessibilityLabel={[name, role, sentence].filter(Boolean).join('. ')}
            accessibilityHint={manageable ? t('members.manageHint') : undefined}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
            <Avatar name={name} size={44} />
            <View style={styles.text}>
                <Text style={styles.name} numberOfLines={1}>{name}</Text>
                {sentence ? <Text style={styles.sentence}>{sentence}</Text> : null}
            </View>
            <RoleBadge role={member.role_key} size="sm" />
            {manageable ? <Icon name="ellipsis-horizontal" size={18} color={c.textSecondary} /> : null}
        </Pressable>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        row: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            minHeight: 72,
            paddingVertical: spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: c.border,
        },
        pressed: { backgroundColor: c.surfaceMuted },
        text: { flex: 1, gap: 2 },
        name: { ...textStyles.labelMedium, color: c.textPrimary },
        sentence: { ...textStyles.paragraphSmall, color: c.textSecondary },
    });
