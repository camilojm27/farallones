import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './ui/Icon';
import { useTranslation } from 'react-i18next';
import { visibilityLabel } from '../utils/labels';
import type { CommunityVisibility } from '../types';
import { textStyles } from '../constants/typography';
import { spacing } from '../constants/spacing';
import { useTheme } from '../hooks/useTheme';
import { useThemedStyles } from '../hooks/useThemedStyles';
import type { ThemeTokens } from '../theme';

interface Props {
    visibility: CommunityVisibility;
    size?: 'sm' | 'md';
}

const ICONS: Record<CommunityVisibility, IconName> = {
    public_request: 'earth',
    private_invite: 'lock-closed',
};

/**
 * Who can find and join a community, as a quiet label: a small icon and the
 * text in the secondary ink. No colored pill, so it never competes with the
 * stamp or the date.
 */
export function VisibilityBadge({ visibility, size = 'md' }: Props) {
    const { tokens: c } = useTheme();
    const styles = useThemedStyles(makeStyles);
    useTranslation(); // re-render on language change
    const icon = ICONS[visibility] ?? ICONS.public_request;
    const small = size === 'sm';

    return (
        <View style={[styles.badge, small && styles.badgeSm]}>
            <Icon name={icon} size={small ? 12 : 14} color={c.textSecondary} />
            <Text style={small ? styles.textSm : styles.text} numberOfLines={1}>
                {visibilityLabel(visibility)}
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
            gap: spacing.xs,
            paddingVertical: spacing.xs,
        },
        badgeSm: { paddingVertical: 2 },
        text: { ...textStyles.labelSmall, color: c.textSecondary },
        textSm: { ...textStyles.labelXSmall, color: c.textSecondary },
    });
