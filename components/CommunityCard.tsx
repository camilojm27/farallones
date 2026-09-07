import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Community } from '../types';
import { VisibilityBadge } from './VisibilityBadge';
import { RoleBadge } from './RoleBadge';
import { useThemedStyles } from '../hooks/useThemedStyles';
import { useTheme } from '../hooks/useTheme';
import type { ThemeTokens } from '../theme';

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
                        <Ionicons name="people-circle-outline" size={36} color={c.surface} />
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
                        <Ionicons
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
        borderRadius: 20,
        marginBottom: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: c.border,
        shadowColor: c.textPrimary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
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
        borderRadius: 999,
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
    },
    avatarPlaceholder: {
        backgroundColor: c.highlight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: {
        color: c.brand,
        fontWeight: 'bold',
        fontSize: 22,
    },
    body: {
        paddingTop: 32,
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: 'bold',
        color: c.brand,
        marginBottom: 4,
    },
    description: {
        fontSize: 14,
        color: c.textSecondary,
        lineHeight: 20,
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
        backgroundColor: c.border,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
    },
    memberText: {
        fontSize: 12,
        color: c.textPrimary,
        fontWeight: '600',
    },
});
