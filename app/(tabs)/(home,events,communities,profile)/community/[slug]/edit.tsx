import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useCommunity, useUpdateCommunity } from '../../../../../hooks/useCommunity';
import { useThemedStyles } from '../../../../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../../../../theme';
import { Button, Notice, ScreenHeader, Skeleton, useToast } from '../../../../../components/ui';
import { LoadErrorState } from '../../../../../components/LoadErrorState';
import { textStyles } from '../../../../../constants/typography';
import { spacing } from '../../../../../constants/spacing';
import { radii } from '../../../../../constants/radii';
import { ImagePickerField } from '../../../../../components/ImagePickerField';
import { AccessChoice, NameFields, PinnedFooter, SectionTitle } from '../../../../../components/communityForm/CommunityFields';
import { communitySchema, serverErrorMessage, type CommunityFormValues } from '../../../../../components/communityForm/schema';

/**
 * Editing a community on one page: people come to change one thing, so
 * every section is in view and "Guardar cambios" waits until something
 * actually changed.
 */
export default function EditCommunityScreen() {
    const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const toast = useToast();
    const { t } = useTranslation();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const communityQuery = useCommunity(slug);
    const update = useUpdateCommunity(slug ?? '');
    const [avatarUploading, setAvatarUploading] = useState(false);
    const [coverUploading, setCoverUploading] = useState(false);
    const [submitError, setSubmitError] = useState('');

    const community = communityQuery.data;
    const canEdit = !!community?.viewer?.can_edit;

    const schema = useMemo(() => communitySchema(t), [t]);
    const {
        control,
        handleSubmit,
        reset,
        setValue,
        formState: { errors, isDirty, dirtyFields },
    } = useForm<CommunityFormValues>({
        resolver: zodResolver(schema),
        defaultValues: { name: '', description: '', visibility: 'public_request', avatar_key: undefined, cover_key: undefined },
    });

    useEffect(() => {
        if (community && !isDirty) {
            reset({
                name: community.name ?? '',
                description: community.description ?? '',
                visibility: community.visibility,
                avatar_key: undefined,
                cover_key: undefined,
            });
        }
    }, [community, reset, isDirty]);

    const onSubmit = async (values: CommunityFormValues) => {
        if (avatarUploading || coverUploading) return;
        setSubmitError('');
        try {
            await update.mutateAsync({
                name: values.name.trim(),
                description: values.description?.trim() || null,
                visibility: values.visibility,
                ...(dirtyFields.avatar_key ? { avatar_key: values.avatar_key ?? null } : {}),
                ...(dirtyFields.cover_key ? { cover_key: values.cover_key ?? null } : {}),
            });
            toast.show(t('editCommunity.saved'));
            router.back();
        } catch (error: any) {
            setSubmitError(serverErrorMessage(error, t('editCommunity.updateError')));
        }
    };

    if (communityQuery.isError && !community) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScreenHeader back title={t('editCommunity.title')} size="compact" />
                <LoadErrorState onRetry={() => void communityQuery.refetch()} />
            </SafeAreaView>
        );
    }

    if (communityQuery.isLoading || !community) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScreenHeader back title={t('editCommunity.title')} size="compact" />
                <View style={styles.skeleton} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <Skeleton width="40%" height={18} />
                    <Skeleton height={52} radius={radii.field} />
                    <Skeleton height={112} radius={radii.field} />
                    <Skeleton width="40%" height={18} />
                    <Skeleton height={84} radius={radii.card} />
                    <Skeleton height={84} radius={radii.card} />
                </View>
            </SafeAreaView>
        );
    }

    if (!canEdit) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <ScreenHeader back title={t('editCommunity.title')} size="compact" />
                <View style={styles.content}>
                    <Text style={styles.sentence}>{t('editCommunity.noPermissionMessage')}</Text>
                </View>
            </SafeAreaView>
        );
    }

    const uploading = avatarUploading || coverUploading;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader back title={t('editCommunity.title')} size="compact" />

            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    style={styles.flex}
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.section}>
                        <SectionTitle>{t('editCommunity.sectionName')}</SectionTitle>
                        <NameFields control={control} errors={errors} />
                    </View>

                    <View style={styles.section}>
                        <SectionTitle>{t('editCommunity.sectionAccess')}</SectionTitle>
                        <AccessChoice control={control} />
                    </View>

                    <View style={styles.section}>
                        <SectionTitle>{t('editCommunity.sectionImages')}</SectionTitle>
                        <ImagePickerField
                            label={t('createCommunity.coverLabel')}
                            purpose="community_cover"
                            community={slug}
                            currentUrl={community.cover_image_url}
                            onUploadingChange={setCoverUploading}
                            onChange={(key) => setValue('cover_key', key, { shouldDirty: true })}
                        />
                        <ImagePickerField
                            label={t('createCommunity.avatarLabel')}
                            purpose="community_avatar"
                            community={slug}
                            currentUrl={community.avatar_url}
                            shape="avatar"
                            onUploadingChange={setAvatarUploading}
                            onChange={(key) => setValue('avatar_key', key, { shouldDirty: true })}
                        />
                    </View>

                    {submitError ? <Notice kind="negative" message={submitError} /> : null}
                </ScrollView>

                <PinnedFooter>
                    <Button
                        title={t('editCommunity.submit')}
                        // The submit handler owns its own error path; the
                        // wrapper keeps the touch handler's event out of it.
                        onPress={() => {
                            void handleSubmit(onSubmit)();
                        }}
                        loading={update.isPending}
                        disabled={!isDirty || uploading}
                    />
                </PinnedFooter>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: c.background },
        flex: { flex: 1 },
        content: { paddingHorizontal: spacing.screen, paddingBottom: spacing.xl, gap: spacing['2xl'] },
        section: {},
        sentence: { ...textStyles.paragraphMedium, color: c.textSecondary },
        skeleton: { paddingHorizontal: spacing.screen, gap: spacing.lg },
    });
