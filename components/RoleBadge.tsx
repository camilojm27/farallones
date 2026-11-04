import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { roleLabel } from '../utils/labels';
import type { CommunityRoleKey } from '../types';
import { textStyles } from '../constants/typography';
import { spacing } from '../constants/spacing';
import { radii } from '../constants/radii';
import { useTheme } from '../hooks/useTheme';
import type { ThemeTokens } from '../theme';

interface Props {
    role: CommunityRoleKey | null | undefined;
    size?: 'sm' | 'md';
}

interface RoleStyle {
    icon: keyof typeof Ionicons.glyphMap | null;
    fg: string;
    bg: string;
}

/** Text always uses an ink or `*Text` token: the plain accents fail AA. */
const roleStyles = (c: ThemeTokens): Record<string, RoleStyle> => ({
    owner: { icon: 'star', fg: c.onHighlight, bg: c.highlight },
    admin: { icon: 'shield-checkmark', fg: c.brand, bg: c.brandSubtle },
    moderator: { icon: 'hammer', fg: c.dangerText, bg: c.dangerSubtle },
    member: { icon: 'person', fg: c.textPrimary, bg: c.surfaceMuted },
});

/** A Base badge naming the viewer's role in a community. */
export function RoleBadge({ role, size = 'md' }: Props) {
    const { tokens: c } = useTheme();
    useTranslation(); // re-render on language change so roleLabel stays current
    if (!role) {
        return null;
    }

    const config = roleStyles(c)[role] ?? { icon: null, fg: c.textPrimary, bg: c.surfaceMuted };
    const small = size === 'sm';

    return (
        <View style={[styles.badge, { backgroundColor: config.bg }, small && styles.badgeSm]}>
            {config.icon ? <Ionicons name={config.icon} size={small ? 11 : 13} color={config.fg} /> : null}
            <Text style={[small ? textStyles.labelXSmall : textStyles.labelSmall, { color: config.fg }]}>
                {roleLabel(role)}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: radii.xs,
    },
    badgeSm: {
        paddingVertical: 2,
    },
});
