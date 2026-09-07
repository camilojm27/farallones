import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { roleLabel } from '../utils/labels';
import type { CommunityRoleKey } from '../types';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { useTheme } from '../hooks/useTheme';
import type { ThemeTokens } from '../theme';

interface Props {
    role: CommunityRoleKey | null | undefined;
    size?: 'sm' | 'md';
}

interface RoleStyle {
    icon: keyof typeof FontAwesome.glyphMap | null;
    tint: string;
    bg: string;
    border: string;
}

const roleStyles = (c: ThemeTokens): Record<string, RoleStyle> => ({
    owner: {
        icon: 'star',
        tint: c.textPrimary,
        bg: c.warningSubtle,
        border: c.warningSubtle,
    },
    admin: {
        icon: 'shield',
        tint: c.brand,
        bg: c.brandSubtle,
        border: c.brandSubtleStrong,
    },
    moderator: {
        icon: 'gavel',
        tint: c.danger,
        bg: c.dangerSubtle,
        border: c.danger,
    },
    member: {
        icon: 'user',
        tint: c.success,
        bg: c.successSubtle,
        border: c.success,
    },
});

export function RoleBadge({ role, size = 'md' }: Props) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    useTranslation(); // re-render on language change so roleLabel stays current
    if (!role) {
        return null;
    }

    const config = roleStyles(c)[role] ?? {
        icon: null,
        tint: c.textSecondary,
        bg: c.border,
        border: c.border,
    };
    const label = roleLabel(role);
    const small = size === 'sm';

    return (
        <View
            style={[
                styles.badge,
                {
                    backgroundColor: config.bg,
                    borderColor: config.border,
                },
                small && styles.badgeSm,
            ]}
        >
            {config.icon ? (
                <FontAwesome
                    name={config.icon}
                    size={small ? 10 : 12}
                    color={config.tint}
                    style={{ marginRight: 6 }}
                />
            ) : null}
            <Text style={[styles.label, { color: config.tint }, small && styles.labelSm]}>
                {label}
            </Text>
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
    },
    badgeSm: {
        paddingHorizontal: 10,
        paddingVertical: 3,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
    },
    labelSm: {
        fontSize: 11,
    },
});
