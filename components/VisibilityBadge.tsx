import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/Colors';
import type { CommunityVisibility } from '../types';

interface Props {
    visibility: CommunityVisibility;
    size?: 'sm' | 'md';
}

const CONFIG: Record<
    CommunityVisibility,
    { label: string; icon: keyof typeof Ionicons.glyphMap; tint: string; bg: string }
> = {
    public_request: {
        label: 'Pública',
        icon: 'earth-outline',
        tint: COLORS.success,
        bg: 'rgba(90, 140, 111, 0.12)',
    },
    private_invite: {
        label: 'Por invitación',
        icon: 'lock-closed-outline',
        tint: COLORS.primary,
        bg: 'rgba(107, 76, 154, 0.12)',
    },
};

export function VisibilityBadge({ visibility, size = 'md' }: Props) {
    const config = CONFIG[visibility] ?? CONFIG.public_request;
    const small = size === 'sm';

    return (
        <View
            style={[
                styles.badge,
                { backgroundColor: config.bg },
                small && styles.badgeSm,
            ]}
        >
            <Ionicons
                name={config.icon}
                size={small ? 12 : 14}
                color={config.tint}
                style={{ marginRight: 6 }}
            />
            <Text style={[styles.label, { color: config.tint }, small && styles.labelSm]}>
                {config.label}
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
    },
    badgeSm: {
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
    },
    labelSm: {
        fontSize: 11,
    },
});
