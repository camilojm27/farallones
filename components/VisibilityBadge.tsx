import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { visibilityLabel } from '../utils/labels';
import type { CommunityVisibility } from '../types';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { useTheme } from '../hooks/useTheme';
import type { ThemeTokens } from '../theme';

interface Props {
    visibility: CommunityVisibility;
    size?: 'sm' | 'md';
}

const visibilityStyles = (
    c: ThemeTokens,
): Record<
    CommunityVisibility,
    { icon: keyof typeof Ionicons.glyphMap; tint: string; bg: string }
> => ({
    public_request: {
        icon: 'earth-outline',
        tint: c.success,
        bg: c.successSubtle,
    },
    private_invite: {
        icon: 'lock-closed-outline',
        tint: c.brand,
        bg: c.brandSubtle,
    },
});

export function VisibilityBadge({ visibility, size = 'md' }: Props) {
    const { tokens } = useTheme();
    const styles = useThemedStyles(makeStyles);
    useTranslation(); // re-render on language change
    const config = visibilityStyles(tokens);
    const { icon, tint, bg } = config[visibility] ?? config.public_request;
    const label = visibilityLabel(visibility);
    const small = size === 'sm';

    return (
        <View
            style={[
                styles.badge,
                { backgroundColor: bg },
                small && styles.badgeSm,
            ]}
        >
            <Ionicons
                name={icon}
                size={small ? 12 : 14}
                color={tint}
                style={{ marginRight: 6 }}
            />
            <Text style={[styles.label, { color: tint }, small && styles.labelSm]}>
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
