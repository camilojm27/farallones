import React, { useContext, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/ui/Icon';
import { useTranslation } from 'react-i18next';
import { Button, IconButton, Notice } from '../../components/ui';
import { ToggleRow } from '../../components/ToggleRow';
import { DynamicProfileField } from '../../components/DynamicProfileField';
import { AuthContext } from '../../context/AuthContext';
import { useConsumeInvite, useInviteJoinForm, useInvitePreview } from '../../hooks/useInvite';
import { buildExtraData, fieldId, missingFieldErrors, requiredFieldErrors, type DynamicValue } from '../../utils/joinForm';
import type { InviteErrorCode } from '../../types';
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
    const [newsOptIn, setNewsOptIn] = useState(true);
    const [values, setValues] = useState<Record<string, DynamicValue>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [generalError, setGeneralError] = useState('');

    const preview = previewQuery.data;
    // FARA-68 — a signed-in user answers only what the community still needs from them.
    const formQuery = useInviteJoinForm(code, !!user && !!preview);
    const pendingFields = useMemo(
        () => (formQuery.data?.field_requirements ?? []).filter((field) => !field.already_satisfied),
        [formQuery.data?.field_requirements],
    );
    const formError = (formQuery.error as any)?.response;
    const notForYou = formError?.status === 403;
    const requirementCount = preview?.field_requirements.length ?? 0;

    const errorMessage = (err: any): string => {
        const response = err?.response;
        if (!response) return t('errors.network');
        const errorCode = response.data?.code as InviteErrorCode | undefined;
        switch (errorCode) {
            case 'already_member':
                return t('invite.alreadyMember');
            case 'invite_exhausted':
                return t('invite.usedUp');
            case 'invite_not_for_you':
                return t('invite.notForYou');
        }
        if (response.status === 404) return t('invite.invalid');
        return response.data?.message ?? t('invite.joinError');
    };

    const handleJoin = () => {
        if (!code) return;
        if (!user) {
            Alert.alert(t('invite.loginTitle'), t('invite.loginMessage'), [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('invite.loginCta'), onPress: () => router.replace(loginWithReturnTo(`/invite/${code}`) as any) },
            ]);
            return;
        }
        const nextErrors = requiredFieldErrors(pendingFields, values, t);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;
        setGeneralError('');

        consume.mutate({ code, news_opt_in: newsOptIn, extra_data: buildExtraData(pendingFields, values) }, {
            onSuccess: (result) => {
                router.replace({
                    pathname: `/(communities)/community/${result.community.slug}` as any,
                    params: result.verification_status === 'pending_verification' ? { verificationPending: '1' } : {},
                });
            },
            onError: (err: any) => {
                if (err?.response?.status === 422) {
                    const fieldErrors = missingFieldErrors(err.response.data?.missing_fields, t);
                    if (Object.keys(fieldErrors).length > 0) {
                        setErrors(fieldErrors);
                        setGeneralError(t('join.missingData'));
                        // The server knows something the form didn't: ask again from scratch.
                        void formQuery.refetch();
                        return;
                    }
                }
                Alert.alert(t('invite.joinErrorTitle'), errorMessage(err));
            },
        });
    };

    if (previewQuery.isLoading || (!!user && formQuery.isLoading)) {
        return (
            <SafeAreaView style={styles.centered} edges={['top']}>
                <ActivityIndicator size="large" color={c.brand} />
            </SafeAreaView>
        );
    }

    if (previewQuery.isError || !preview || formError?.status === 404) {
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

            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <ScrollView
                style={styles.flex}
                contentContainerStyle={styles.body}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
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

                {!user && requirementCount > 0 ? (
                    <Text style={styles.requirementsHint}>
                        {t('invite.requirementsHint', { count: requirementCount })}
                    </Text>
                ) : null}

                {notForYou ? (
                    <Notice kind="negative" message={t('invite.notForYou')} style={styles.notice} />
                ) : null}

                {generalError ? (
                    <Notice kind="negative" message={generalError} style={styles.notice} />
                ) : null}

                {pendingFields.length > 0 ? (
                    <View style={styles.fields}>
                        <Text style={styles.fieldsIntro}>{t('invite.fieldsIntro')}</Text>
                        {pendingFields.map((field) => {
                            const id = fieldId(field);
                            return (
                                <DynamicProfileField
                                    key={id}
                                    requirement={field}
                                    value={values[id]}
                                    onChange={(next) => setValues((prev) => ({ ...prev, [id]: next }))}
                                    error={errors[id]}
                                />
                            );
                        })}
                    </View>
                ) : null}
            </ScrollView>

            <View style={styles.footer}>
                <ToggleRow
                    icon="megaphone-outline"
                    label={t('join.newsOptIn')}
                    value={newsOptIn}
                    onChange={setNewsOptIn}
                />
                <Button
                    title={t('invite.join')}
                    variant="primary"
                    onPress={handleJoin}
                    loading={consume.isPending}
                    disabled={notForYou}
                />
            </View>
            </KeyboardAvoidingView>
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
    flex: { flex: 1 },
    body: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.lg },
    requirementsHint: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: spacing.lg },
    notice: { marginTop: spacing.lg },
    fields: { marginTop: spacing.xl },
    fieldsIntro: { ...textStyles.paragraphMedium, color: c.textSecondary, marginBottom: spacing.md },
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
