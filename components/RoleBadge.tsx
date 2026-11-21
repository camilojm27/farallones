import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { roleLabel } from '../utils/labels';
import type { CommunityRoleKey } from '../types';
import { textStyles } from '../constants/typography';
import { spacing } from '../constants/spacing';
import { radii } from '../constants/radii';
import { useThemedStyles } from '../hooks/useThemedStyles';
import type { ThemeTokens } from '../theme';

interface Props {
    role: CommunityRoleKey | null | undefined;
    size?: 'sm' | 'md';
}

const STAFF = new Set(['owner', 'admin', 'moderator']);

/**
 * Someone's role in a community, as a quiet label. Roles are told apart by
 * their name, not by color: staff get a faint Montaña fill, members are
 * plain text. Never a stamp (guide, section 6).
 */
export function RoleBadge({ role, size = 'md' }: Props) {
    const styles = useThemedStyles(makeStyles);
    useTranslation(); // re-render on language change so roleLabel stays current
    if (!role) {
        return null;
    }

    const staff = STAFF.has(String(role).toLowerCase());
    const small = size === 'sm';

    return (
        <View style={[styles.badge, staff && styles.staff, small && styles.badgeSm]}>
            <Text style={[small ? styles.textSm : styles.text, staff && styles.staffText]} numberOfLines={1}>
                {roleLabel(role)}
            </Text>
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        badge: {
            alignSelf: 'flex-start',
            paddingVertical: spacing.xs,
            borderRadius: radii.pill,
        },
        badgeSm: { paddingVertical: 2 },
        staff: {
            backgroundColor: c.brandSubtle,
            paddingHorizontal: spacing.sm,
        },
        text: { ...textStyles.labelSmall, color: c.textSecondary },
        textSm: { ...textStyles.labelXSmall, color: c.textSecondary },
        staffText: { color: c.brandStrong },
    });
