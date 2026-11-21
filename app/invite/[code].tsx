import React, { useContext, useMemo, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Avatar, Button, Notice, ScreenHeader, SkeletonRows, useToast } from '../../components/ui';
import { RidgeCover } from '../../components/brand';
import { ToggleRow } from '../../components/ToggleRow';
import FormTextField from '../../components/FormTextField';
import { DynamicProfileField } from '../../components/DynamicProfileField';
import { LoadErrorState } from '../../components/LoadErrorState';
import { CoverControl } from '../../components/communityForm/CoverControl';
import { PinnedFooter } from '../../components/communityForm/CommunityFields';
import {
    INVITE_AVATAR_SIZE,
    INVITE_COVER_HEIGHT,
    InviteSkeleton,
    PANEL_OVERLAP,
    RequirementList,
} from '../../components/communityForm/InvitePieces';
import { AuthContext } from '../../context/AuthContext';
import { useCommunity } from '../../hooks/useCommunity';
import { useConsumeInvite, useInviteJoinForm, useInvitePreview } from '../../hooks/useInvite';
import { InviteService } from '../../services/InviteService';
import { buildExtraData, fieldId, missingFieldErrors, requiredFieldErrors, type DynamicValue } from '../../utils/joinForm';
import type { InviteErrorCode } from '../../types';
import { roleLabel } from '../../utils/labels';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import { DISPLAY_MAX_FONT_SCALE, textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { radii } from '../../constants/radii';
import { loginWithReturnTo } from '../../utils/deepLinks';

const EXPLORE = '/(events)/events';

/** A stable sky for a community the landing only knows by slug. */
function seedFrom(text: string): number {
    let n = 0;
    for (let i = 0; i < text.length; i += 1) n = (n * 31 + text.charCodeAt(i)) | 0;
    return Math.abs(n);
}

/**
 * The landing of a shared invite, often the first screen someone sees of
 * the app: a "pantalla de cartel" like the community detail, with the
 * community's cover, a page panel riding over it, what joining asks for,
 * and "Unirme" pinned at the bottom.
 */
export default function InviteRedeemScreen() {
    const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const toast = useToast();
    const insets = useSafeAreaInsets();
    const { t } = useTranslation();
    const { code } = useLocalSearchParams<{ code: string }>();
    const { user } = useContext(AuthContext);
    const previewQuery = useInvitePreview(code);
    const consume = useConsumeInvite();
    const [newsOptIn, setNewsOptIn] = useState(true);
    const [values, setValues] = useState<Record<string, DynamicValue>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [generalError, setGeneralError] = useState('');
    const [joinedAlready, setJoinedAlready] = useState(false);

    const preview = previewQuery.data;
    // FARA-68 — a signed-in user answers only what the community still needs from them.
    const formQuery = useInviteJoinForm(code, !!user && !!preview);
    // Signed in, the community itself says whether this person is already in.
    const communityQuery = useCommunity(user && preview ? preview.community.slug : undefined);
    const pendingFields = useMemo(
        () => (formQuery.data?.field_requirements ?? []).filter((field) => !field.already_satisfied),
        [formQuery.data?.field_requirements],
    );
    const formStatus = (formQuery.error as any)?.response?.status as number | undefined;
    const notForYou = formStatus === 403;
    const alreadyMember = joinedAlready || !!communityQuery.data?.viewer?.is_member;

    const leave = () => {
        if (router.canGoBack()) router.back();
        else router.replace((user ? '/(home)' : '/login') as any);
    };

    const errorMessage = (err: any): string => {
        const response = err?.response;
        if (!response) return t('errors.network');
        switch (response.data?.code as InviteErrorCode | undefined) {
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
        if (!code || !preview) return;
        if (!user) {
            router.replace(loginWithReturnTo(`/invite/${code}`) as any);
            return;
        }
        const nextErrors = requiredFieldErrors(pendingFields, values, t);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            setGeneralError(t('join.missingData'));
            return;
        }
        setGeneralError('');

        consume.mutate({ code, news_opt_in: newsOptIn, extra_data: buildExtraData(pendingFields, values) }, {
            onSuccess: (result) => {
                toast.show(
                    result.verification_status === 'pending_verification'
                        ? t('invite.joinedPending', { name: result.community.name })
                        : t('invite.joined', { name: result.community.name }),
                );
                router.replace(`/(communities)/community/${result.community.slug}` as any);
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
                if (err?.response?.data?.code === 'already_member') {
                    setJoinedAlready(true);
                    return;
                }
                setGeneralError(errorMessage(err));
            },
        });
    };

    if (previewQuery.isLoading) {
        return (
            <View style={styles.container}>
                <InviteSkeleton />
            </View>
        );
    }

    const previewStatus = (previewQuery.error as any)?.response?.status as number | undefined;
    if (previewQuery.isError && previewStatus !== 404) {
        // The network failed: that is not an invalid code.
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScreenHeader back={leave} />
                <LoadErrorState onRetry={() => void previewQuery.refetch()} />
            </SafeAreaView>
        );
    }

    if (!preview || formStatus === 404) {
        return <InvalidInvite onLeave={leave} signedIn={!!user} />;
    }

    const community = preview.community;
    const requirements = preview.field_requirements;
    const coverUrl = community.cover_image_url;

    const footer = alreadyMember ? (
        <Button
            title={t('invite.goToCommunity')}
            onPress={() => router.replace(`/(communities)/community/${community.slug}` as any)}
        />
    ) : notForYou ? (
        <Button title={t('invite.goExplore')} variant="secondary" onPress={() => router.replace(EXPLORE as any)} />
    ) : (
        <Button
            title={t('invite.join')}
            onPress={handleJoin}
            loading={consume.isPending}
            disabled={!!user && formQuery.isLoading}
        />
    );

    return (
        <View style={styles.container}>
            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    style={styles.flex}
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.cover}>
                        {coverUrl ? (
                            <Image source={{ uri: coverUrl }} style={styles.fill} accessibilityIgnoresInvertColors />
                        ) : (
                            <RidgeCover seed={communityQuery.data?.id ?? seedFrom(community.slug)} style={styles.fill} />
                        )}
                    </View>

                    <View style={styles.panel}>
                        <View style={styles.avatarWrap}>
                            <Avatar
                                name={community.name}
                                source={community.avatar_url ? { uri: community.avatar_url } : null}
                                size={INVITE_AVATAR_SIZE}
                                shape="community"
                            />
                        </View>

                        <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}>
                            {community.name}
                        </Text>
                        <Text style={styles.lead}>
                            {alreadyMember
                                ? t('invite.alreadyMember')
                                : `${t('invite.invitedTo', { name: community.name })} ${t('invite.joinAs', { role: roleLabel(preview.role_on_join) })}`}
                        </Text>
                        {community.description ? <Text style={styles.description}>{community.description}</Text> : null}

                        {!alreadyMember && notForYou ? <Notice kind="negative" message={t('invite.notForYou')} /> : null}

                        {!alreadyMember && !notForYou && !user && requirements.length > 0 ? (
                            <View style={styles.section}>
                                <Text style={styles.sectionTitle} accessibilityRole="header">{t('invite.asksTitle')}</Text>
                                <Text style={styles.support}>{t('invite.requirementsHint', { count: requirements.length })}</Text>
                                <RequirementList requirements={requirements} />
                            </View>
                        ) : null}

                        {!alreadyMember && !notForYou && user ? (
                            formQuery.isLoading ? (
                                <SkeletonRows count={2} leading="none" style={styles.section} />
                            ) : formQuery.isError ? (
                                <LoadErrorState onRetry={() => void formQuery.refetch()} />
                            ) : pendingFields.length > 0 ? (
                                <View style={styles.section}>
                                    <Text style={styles.sectionTitle} accessibilityRole="header">{t('invite.asksTitle')}</Text>
                                    <Text style={styles.support}>{t('invite.fieldsIntro')}</Text>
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
                            ) : null
                        ) : null}

                        {!alreadyMember && !notForYou ? (
                            <ToggleRow icon="megaphone-outline" label={t('join.newsOptIn')} value={newsOptIn} onChange={setNewsOptIn} />
                        ) : null}

                        {generalError ? <Notice kind="negative" message={generalError} /> : null}
                    </View>
                </ScrollView>

                <PinnedFooter hint={!user && !alreadyMember && !notForYou ? t('invite.signedOutHint') : undefined}>
                    {footer}
                </PinnedFooter>
            </KeyboardAvoidingView>

            <CoverControl
                icon={router.canGoBack() ? 'arrow-back' : 'close'}
                label={router.canGoBack() ? t('common.back') : t('common.close')}
                onPress={leave} onPhoto={!!coverUrl} top={insets.top + spacing.sm} />
        </View>
    );
}

/** An invite that no longer works: what happened, another code, or Explorar. */
function InvalidInvite({ onLeave, signedIn }: { onLeave: () => void; signedIn: boolean }) {
    const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const { t } = useTranslation();
    const [nextCode, setNextCode] = useState('');
    const normalized = InviteService.normalizeCode(nextCode);

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <ScreenHeader back={onLeave} title={t('invite.invalidTitle')} subtitle={t('invite.invalidBody')} size="compact" />
            <View style={styles.invalidBody}>
                <FormTextField
                    label={t('invite.codeLabel')}
                    value={nextCode}
                    onChangeText={setNextCode}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="go"
                    onSubmitEditing={() => normalized && router.replace(`/invite/${normalized}` as any)}
                />
                <Button
                    title={t('invite.openCode')}
                    variant="inverse"
                    disabled={!normalized}
                    onPress={() => router.replace(`/invite/${normalized}` as any)}
                />
                <Button
                    title={signedIn ? t('invite.goExplore') : t('invite.loginCta')}
                    variant="ghost"
                    size="medium"
                    onPress={() => router.replace((signedIn ? EXPLORE : '/login') as any)}
                />
            </View>
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: c.background },
        flex: { flex: 1 },
        scroll: { paddingBottom: spacing.xl },
        cover: { height: INVITE_COVER_HEIGHT, width: '100%', backgroundColor: c.surfaceMuted },
        fill: { width: '100%', height: '100%' },
        panel: {
            marginTop: -PANEL_OVERLAP,
            borderTopLeftRadius: radii.sheet,
            borderTopRightRadius: radii.sheet,
            backgroundColor: c.background,
            paddingHorizontal: spacing.screen,
            gap: spacing.lg,
        },
        avatarWrap: {
            marginTop: -INVITE_AVATAR_SIZE / 2,
            marginBottom: -spacing.xs,
            padding: 4,
            backgroundColor: c.background,
            borderRadius: radii.card + 4,
            alignSelf: 'flex-start',
        },
        title: { ...textStyles.headingLarge, color: c.textPrimary },
        lead: { ...textStyles.paragraphMedium, color: c.textPrimary },
        description: { ...textStyles.paragraphMedium, color: c.textSecondary },
        section: { gap: spacing.sm, marginTop: spacing.sm },
        sectionTitle: { ...textStyles.labelLarge, color: c.textPrimary },
        support: { ...textStyles.paragraphSmall, color: c.textSecondary },
        invalidBody: { paddingHorizontal: spacing.screen, gap: spacing.md },
    });
