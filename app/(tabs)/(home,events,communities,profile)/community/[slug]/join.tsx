import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { spacing } from '../../../../../constants/spacing';
import { textStyles } from '../../../../../constants/typography';
import { radii } from '../../../../../constants/radii';
import { Avatar, Button, Notice, ScreenHeader, Skeleton, SkeletonRows, useToast } from '../../../../../components/ui';
import { ToggleRow } from '../../../../../components/ToggleRow';
import FormTextField from '../../../../../components/FormTextField';
import { DynamicProfileField } from '../../../../../components/DynamicProfileField';
import { LoadErrorState } from '../../../../../components/LoadErrorState';
import { PinnedFooter } from '../../../../../components/communityForm/CommunityFields';
import { useCommunity, useCommunityJoinForm, useRequestJoinCommunity } from '../../../../../hooks/useCommunity';
import { buildExtraData, fieldId, missingFieldErrors, requiredFieldErrors, type DynamicValue } from '../../../../../utils/joinForm';
import { useThemedStyles } from '../../../../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../../../../theme';

/**
 * Asking to join a community that reviews who comes in: the community as a
 * row and what happens next, why the data is asked and who sees it, the
 * fields, and "Pedir ingreso" pinned at the bottom.
 */
export default function CommunityJoinScreen() {
    const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const toast = useToast();
    const { t } = useTranslation();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const formQuery = useCommunityJoinForm(slug);
    // Already cached when coming from the community: gives the avatar.
    const communityQuery = useCommunity(slug);
    const requestJoin = useRequestJoinCommunity(slug ?? '');

    const [message, setMessage] = useState('');
    const [newsOptIn, setNewsOptIn] = useState(true);
    const [values, setValues] = useState<Record<string, DynamicValue>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [generalError, setGeneralError] = useState('');

    const form = formQuery.data;
    const requirements = useMemo(() => form?.field_requirements ?? [], [form?.field_requirements]);
    const pendingFields = useMemo(() => requirements.filter((field) => !field.already_satisfied), [requirements]);
    const satisfiedCount = requirements.length - pendingFields.length;

    const submit = async () => {
        const nextErrors = requiredFieldErrors(pendingFields, values, t);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            setGeneralError(t('join.missingData'));
            return;
        }
        setGeneralError('');

        try {
            await requestJoin.mutateAsync({
                message: message.trim() || null,
                extra_data: buildExtraData(pendingFields, values),
                source: 'mobile_app',
                news_opt_in: newsOptIn,
            });
            toast.show(t('join.sent'));
            if (router.canGoBack()) router.back();
            else router.replace(`/community/${slug}` as any);
        } catch (err: any) {
            const status = err?.response?.status;
            if (status === 422) {
                const fieldErrors = missingFieldErrors(err.response.data?.missing_fields, t);
                if (Object.keys(fieldErrors).length > 0) {
                    setErrors(fieldErrors);
                    setGeneralError(t('join.missingData'));
                    return;
                }
                const serverErrors = err.response.data?.errors;
                setGeneralError(
                    serverErrors ? Object.values(serverErrors).flat().join('\n') : err.response.data?.message ?? t('join.checkData'),
                );
                return;
            }
            if (status === 409) {
                setGeneralError(err.response.data?.message ?? t('join.pendingRequest'));
                return;
            }
            setGeneralError(err?.response?.data?.message ?? t('join.sendError'));
        }
    };

    if (formQuery.isLoading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScreenHeader back title={t('join.title')} size="compact" />
                <View style={styles.content} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <SkeletonRows count={1} leading="community" />
                    <Skeleton width="90%" height={14} />
                    <Skeleton height={52} radius={radii.field} />
                    <Skeleton height={52} radius={radii.field} />
                    <Skeleton height={112} radius={radii.field} />
                </View>
            </SafeAreaView>
        );
    }

    if (!form) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScreenHeader back title={t('join.title')} size="compact" />
                <LoadErrorState onRetry={() => void formQuery.refetch()} />
            </SafeAreaView>
        );
    }

    const community = form.community;
    const avatarUrl = communityQuery.data?.avatar_url;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader back title={t('join.title')} size="compact" />

            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    style={styles.flex}
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.communityRow}>
                        <Avatar name={community.name} source={avatarUrl ? { uri: avatarUrl } : null} size={48} shape="community" />
                        <View style={styles.communityText}>
                            <Text style={styles.communityName} numberOfLines={2}>{community.name}</Text>
                            <Text style={styles.support}>{t('join.nextReview')}</Text>
                        </View>
                    </View>

                    {pendingFields.length > 0 ? (
                        <Text style={styles.why}>
                            {satisfiedCount > 0
                                ? `${t('join.whyData', { name: community.name })} ${t('join.progress', { satisfied: satisfiedCount, total: requirements.length, pending: pendingFields.length })}`
                                : t('join.whyData', { name: community.name })}
                        </Text>
                    ) : requirements.length > 0 ? (
                        <Text style={styles.why}>{t('join.allSet', { name: community.name })}</Text>
                    ) : null}

                    {generalError ? <Notice kind="negative" message={generalError} /> : null}

                    {pendingFields.length > 0 && (
                        <View>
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
                    )}

                    <FormTextField
                        label={t('join.messageLabel')}
                        value={message}
                        onChangeText={setMessage}
                        placeholder={t('join.messagePlaceholder')}
                        multiline
                        numberOfLines={4}
                        style={styles.textArea}
                    />

                    <ToggleRow icon="megaphone-outline" label={t('join.newsOptIn')} value={newsOptIn} onChange={setNewsOptIn} />
                </ScrollView>

                <PinnedFooter>
                    <Button title={t('join.submit')} onPress={() => void submit()} loading={requestJoin.isPending} />
                </PinnedFooter>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: c.background },
        flex: { flex: 1 },
        content: { paddingHorizontal: spacing.screen, paddingBottom: spacing.xl, gap: spacing.lg },
        communityRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            paddingBottom: spacing.lg,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: c.border,
        },
        communityText: { flex: 1, gap: 2 },
        communityName: { ...textStyles.labelMedium, color: c.textPrimary },
        support: { ...textStyles.paragraphSmall, color: c.textSecondary },
        why: { ...textStyles.paragraphMedium, color: c.textSecondary },
        textArea: { minHeight: 112, paddingTop: spacing.md, paddingBottom: spacing.md, textAlignVertical: 'top' },
    });
