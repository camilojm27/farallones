import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Icon } from './ui/Icon';
import type { Community } from '../types';
import { VisibilityBadge } from './VisibilityBadge';
import { RoleBadge } from './RoleBadge';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { useTheme } from '../hooks/useTheme';
import type { ThemeTokens } from '../theme';
import { fonts, textStyles } from '../constants/typography';
import { radii } from '../constants/radii';

interface Props {
    community: Community;
    onPress?: () => void;
}

export function CommunityCard({ community, onPress }: Props) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const memberCount = community.member_count ?? 0;
    const role = community.viewer?.role_key;

    return (
        <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
            <View style={styles.coverContainer}>
                {community.cover_image_url ? (
                    <Image
                        source={{ uri: community.cover_image_url }}
                        style={styles.cover}
                    />
                ) : (
                    <View style={[styles.cover, styles.coverPlaceholder]}>
                        <Icon name="people-circle-outline" size={36} color={c.onBrand} />
                    </View>
                )}
                <View style={styles.avatarWrapper}>
                    {community.avatar_url ? (
                        <Image
                            source={{ uri: community.avatar_url }}
                            style={styles.avatar}
                        />
                    ) : (
                        <View style={[styles.avatar, styles.avatarPlaceholder]}>
                            <Text style={styles.avatarInitial}>
                                {community.name?.charAt(0).toUpperCase() ?? '?'}
                            </Text>
                        </View>
                    )}
                </View>
            </View>

            <View style={styles.body}>
                <Text style={styles.title} numberOfLines={1}>
                    {community.name}
                </Text>
                {community.description ? (
                    <Text style={styles.description} numberOfLines={2}>
                        {community.description}
                    </Text>
                ) : null}

                <View style={styles.metaRow}>
                    <View style={styles.memberPill}>
                        <Icon
                            name="people-outline"
                            size={13}
                            color={c.textPrimary}
                            style={{ marginRight: 4 }}
                        />
                        <Text style={styles.memberText}>
                            {memberCount} {memberCount === 1 ? 'miembro' : 'miembros'}
                        </Text>
                    </View>
                    <VisibilityBadge visibility={community.visibility} size="sm" />
                    {role ? <RoleBadge role={role} size="sm" /> : null}
                </View>
            </View>
        </TouchableOpacity>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    card: {
        backgroundColor: c.surface,
        borderRadius: radii.card,
        marginBottom: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: c.border,
    },
    coverContainer: {
        height: 96,
        position: 'relative',
        backgroundColor: c.brand,
    },
    cover: {
        width: '100%',
        height: '100%',
    },
    coverPlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.brand,
    },
    avatarWrapper: {
        position: 'absolute',
        bottom: -22,
        left: 16,
        padding: 3,
        backgroundColor: c.surface,
        borderRadius: radii.card + 3,
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: radii.card,
    },
    avatarPlaceholder: {
        backgroundColor: c.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: {
        color: c.brandStrong,
        fontFamily: fonts.display,
        fontSize: 22,
    },
    body: {
        paddingTop: 32,
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
    title: {
        ...textStyles.labelLarge,
        color: c.textPrimary,
        marginBottom: 4,
    },
    description: {
        ...textStyles.paragraphSmall,
        color: c.textSecondary,
        marginBottom: 12,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
    },
    memberPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: c.surfaceMuted,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
    },
    memberText: {
        ...textStyles.labelXSmall,
        color: c.textPrimary,
    },
});
