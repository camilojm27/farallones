import React, { useContext } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui';
import { AuthContext } from '../../context/AuthContext';
import { useConsumeInvite, useInvitePreview } from '../../hooks/useInvite';
import { roleLabel } from '../../utils/labels';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import { useTheme } from '../../hooks/useTheme';
import type { ThemeTokens } from '../../theme';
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
                router.replace(`/(community)/${result.community.slug}` as any);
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
                <Ionicons name="alert-circle-outline" size={48} color={c.textSecondary} />
                <Text style={styles.errorTitle}>{t('invite.invalidTitle')}</Text>
                <Text style={styles.errorText}>{t('invite.invalidBody')}</Text>
                <Button title={t('common.back')} variant="secondary" onPress={() => router.replace('/(tabs)/communities')} />
            </SafeAreaView>
        );
    }

    const community = preview.community;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.replace('/(tabs)/communities')}
                    accessibilityLabel={t('common.close')}
                >
                    <Ionicons name="close" size={22} color={c.textPrimary} />
                </TouchableOpacity>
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
                    <Ionicons name="ribbon-outline" size={14} color={c.brand} />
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
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        gap: 14,
    },
    header: { paddingHorizontal: 16, paddingVertical: 12 },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: c.surfaceMuted,
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: { flex: 1, alignItems: 'center', paddingHorizontal: 28, paddingTop: 24 },
    avatarWrap: { marginBottom: 24 },
    avatar: { width: 110, height: 110, borderRadius: 55 },
    avatarPlaceholder: {
        backgroundColor: c.brandSubtle,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitial: { color: c.brand, fontWeight: 'bold', fontSize: 44 },
    kicker: {
        fontSize: 13,
        color: c.textSecondary,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 6,
    },
    title: { fontSize: 26, fontWeight: 'bold', color: c.textPrimary, textAlign: 'center', marginBottom: 12 },
    description: { fontSize: 15, color: c.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
    rolePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: c.brandSubtle,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
    },
    rolePillText: { color: c.brand, fontWeight: '700', fontSize: 13 },
    footer: { padding: 24 },
    errorTitle: { fontSize: 18, fontWeight: 'bold', color: c.textPrimary },
    errorText: { fontSize: 14, color: c.textSecondary, textAlign: 'center', lineHeight: 20 },
});
