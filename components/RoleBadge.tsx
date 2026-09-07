import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { COLORS } from '../constants/Colors';
import { roleLabel } from '../utils/labels';
import type { CommunityRoleKey } from '../types';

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

const ROLE_STYLES: Record<string, RoleStyle> = {
    owner: {
        icon: 'star',
        tint: COLORS.text,
        bg: 'rgba(245, 184, 0, 0.18)',
        border: 'rgba(245, 184, 0, 0.45)',
    },
    admin: {
        icon: 'shield',
        tint: COLORS.primary,
        bg: 'rgba(107, 76, 154, 0.12)',
        border: 'rgba(107, 76, 154, 0.25)',
    },
    moderator: {
        icon: 'gavel',
        tint: COLORS.accent,
        bg: 'rgba(255, 107, 107, 0.12)',
        border: 'rgba(255, 107, 107, 0.3)',
    },
    member: {
        icon: 'user',
        tint: COLORS.success,
        bg: 'rgba(90, 140, 111, 0.12)',
        border: 'rgba(90, 140, 111, 0.25)',
    },
};

export function RoleBadge({ role, size = 'md' }: Props) {
    useTranslation(); // re-render on language change so roleLabel stays current
    if (!role) {
        return null;
    }

    const config = ROLE_STYLES[role] ?? {
        icon: null,
        tint: COLORS.gray,
        bg: COLORS.lightGray,
        border: COLORS.lightGray,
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

const styles = StyleSheet.create({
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
