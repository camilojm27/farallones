import React, { useContext } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/ui/Icon';
import { useTranslation } from 'react-i18next';
import { Button, IconButton } from '../../components/ui';
import { AuthContext } from '../../context/AuthContext';
import { useConsumeInvite, useInvitePreview } from '../../hooks/useInvite';
import { roleLabel } from '../../utils/labels';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeTokens } from '../../theme';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { radii } from '../../constants/radii';
import { loginWithReturnTo } from '../../utils/deepLinks';

export default function InviteRedeemScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const { code } = useLocalSearchParams<{ code: string }>();
    const { user } = useContext(AuthContext);
    const previewQuery = useInvitePreview(code);
    const consume = useConsumeInvite();

    const preview = previewQuery.data;

    const handleJoin = () => {
        if (!code) return;
        if (!user) {
            Alert.alert(t('invite.loginTitle'), t('invite.loginMessage'), [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('invite.loginCta'), onPress: () => router.replace(loginWithReturnTo(`/invite/${code}`) as any) },
            ]);
            return;
        }
        consume.mutate(code, {
            onSuccess: (result) => {
                router.replace(`/(communities)/community/${result.community.slug}` as any);
            },
            onError: (err: any) => {
                const status = err?.response?.status;
                const message =
                    status === 409
                        ? err.response.data?.message === 'Already a member'
                            ? t('invite.alreadyMember')
                            : t('invite.usedUp')
                        : status === 404
                          ? t('invite.invalid')
                          : err?.response?.data?.message ?? t('invite.joinError');
                Alert.alert(t('invite.joinErrorTitle'), message);
            },
        });
    };

    if (previewQuery.isLoading) {
        return (
            <SafeAreaView style={styles.centered} edges={['top']}>
                <ActivityIndicator size="large" color={c.brand} />
            </SafeAreaView>
        );
    }

    if (previewQuery.isError || !preview) {
        return (
            <SafeAreaView style={styles.centered} edges={['top']}>
                <Icon name="alert-circle-outline" size={40} color={c.textPrimary} />
                <Text style={styles.errorTitle}>{t('invite.invalidTitle')}</Text>
                <Text style={styles.errorText}>{t('invite.invalidBody')}</Text>
                <Button title={t('common.back')} variant="secondary" onPress={() => router.replace('/(communities)/communities')} />
            </SafeAreaView>
        );
    }

    const community = preview.community;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <IconButton
                    icon="close"
                    onPress={() => router.replace('/(communities)/communities')}
                    accessibilityLabel={t('common.close')}
                />
            </View>

            <View style={styles.body}>
                <View style={styles.avatarWrap}>
                    {community.avatar_url ? (
                        <Image source={{ uri: community.avatar_url }} style={styles.avatar} />
                    ) : (
                        <View style={[styles.avatar, styles.avatarPlaceholder]}>
                            <Text style={styles.avatarInitial}>
                                {community.name?.charAt(0).toUpperCase() ?? '?'}
                            </Text>
                        </View>
                    )}
                </View>

                <Text style={styles.kicker}>{t('invite.kicker')}</Text>
                <Text style={styles.title}>{community.name}</Text>
                {community.description ? (
                    <Text style={styles.description}>{community.description}</Text>
                ) : null}

                <View style={styles.rolePill}>
                    <Icon name="ribbon-outline" size={16} color={c.textPrimary} />
                    <Text style={styles.rolePillText}>
                        {t('invite.joinAs', { role: roleLabel(preview.role_on_join) })}
                    </Text>
                </View>
            </View>

            <View style={styles.footer}>
                <Button
                    title={t('invite.join')}
                    variant="primary"
                    onPress={handleJoin}
                    loading={consume.isPending}
                />
            </View>
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    centered: {
        flex: 1,
        backgroundColor: c.background,
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: spacing.xl,
        gap: spacing.md,
    },
    header: { paddingHorizontal: spacing.screen, paddingVertical: spacing.sm },
    // Left-aligned like every Base hero: artwork, eyebrow, big title, copy.
    body: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xl },
    avatarWrap: { marginBottom: spacing.xl },
    avatar: { width: 88, height: 88, borderRadius: radii.lg },
    avatarPlaceholder: {
        backgroundColor: c.brandSubtleStrong,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: { ...textStyles.headingLarge, color: c.brandStrong },
    kicker: {
        ...textStyles.labelSmall,
        color: c.brand,
        marginBottom: spacing.xs,
    },
    title: { ...textStyles.headingLarge, color: c.textPrimary, marginBottom: spacing.md },
    description: { ...textStyles.paragraphMedium, color: c.textSecondary, marginBottom: spacing.xl },
    rolePill: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: spacing.sm,
        backgroundColor: c.surfaceMuted,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radii.pill,
    },
    rolePillText: { ...textStyles.labelSmall, color: c.textPrimary },
    footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl },
    errorTitle: { ...textStyles.headingSmall, color: c.textPrimary },
    errorText: { ...textStyles.paragraphMedium, color: c.textSecondary },
});
