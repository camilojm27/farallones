import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { visibilityLabel } from '../utils/labels';
import type { CommunityVisibility } from '../types';
import { textStyles } from '../constants/typography';
import { spacing } from '../constants/spacing';
import { radii } from '../constants/radii';
import { useTheme } from '../hooks/useTheme';
import type { ThemeTokens } from '../theme';

interface Props {
    visibility: CommunityVisibility;
    size?: 'sm' | 'md';
}

const visibilityStyles = (
    c: ThemeTokens,
): Record<CommunityVisibility, { icon: keyof typeof Ionicons.glyphMap; fg: string; bg: string }> => ({
    public_request: { icon: 'earth', fg: c.successText, bg: c.successSubtle },
    private_invite: { icon: 'lock-closed', fg: c.brand, bg: c.brandSubtle },
});

/** A Base badge saying who can find and join a community. */
export function VisibilityBadge({ visibility, size = 'md' }: Props) {
    const { tokens } = useTheme();
    useTranslation(); // re-render on language change
    const config = visibilityStyles(tokens);
    const { icon, fg, bg } = config[visibility] ?? config.public_request;
    const small = size === 'sm';

    return (
        <View style={[styles.badge, { backgroundColor: bg }, small && styles.badgeSm]}>
            <Ionicons name={icon} size={small ? 11 : 13} color={fg} />
            <Text style={[small ? textStyles.labelXSmall : textStyles.labelSmall, { color: fg }]}>
                {visibilityLabel(visibility)}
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
