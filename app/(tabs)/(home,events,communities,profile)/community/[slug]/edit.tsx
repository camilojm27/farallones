import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import FormTextField from '../../../../../components/FormTextField';
import { VisibilityBadge } from '../../../../../components/VisibilityBadge';
import { useCommunity, useUpdateCommunity } from '../../../../../hooks/useCommunity';
import { visibilityLabel } from '../../../../../utils/labels';
import type { CommunityVisibility } from '../../../../../types';
import { useThemedStyles } from '../../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../../theme';
import { Button, ScreenHeader } from '../../../../../components/ui';
import { textStyles } from '../../../../../constants/typography';
import { spacing } from '../../../../../constants/spacing';
import { radii } from '../../../../../constants/radii';
import { ImagePickerField } from '../../../../../components/ImagePickerField';

type FormValues = {
    name: string;
    description?: string;
    visibility: CommunityVisibility;
    avatar_key?: string | null;
    cover_key?: string | null;
};

const VISIBILITY_OPTIONS: { value: CommunityVisibility; subtitleKey: string }[] = [
    { value: 'public_request', subtitleKey: 'createCommunity.publicSubtitle' },
    { value: 'private_invite', subtitleKey: 'createCommunity.privateSubtitle' },
];

export default function EditCommunityScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const { t } = useTranslation();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const communityQuery = useCommunity(slug);
    const update = useUpdateCommunity(slug ?? '');

    const community = communityQuery.data;
    const canEdit = !!community?.viewer?.can_edit;
    const [avatarUploading, setAvatarUploading] = useState(false);
    const [coverUploading, setCoverUploading] = useState(false);

    const schema = useMemo(
        () =>
            z.object({
                name: z.string().min(2, t('createCommunity.vNameMin')).max(120, t('createCommunity.vNameMax')),
                description: z.string().max(5000, t('createCommunity.vTooLong')).optional().or(z.literal('')),
                visibility: z.enum(['public_request', 'private_invite']),
                avatar_key: z.string().nullable().optional(),
                cover_key: z.string().nullable().optional(),
            }),
        [t]
    );

    const {
        control,
        handleSubmit,
        reset,
        setValue,
        formState: { errors, isDirty, dirtyFields },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: '',
            description: '',
            visibility: 'public_request',
            avatar_key: undefined,
            cover_key: undefined,
        },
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

    useEffect(() => {
        if (community && !canEdit) {
            Alert.alert(
                t('editCommunity.noPermissionTitle'),
                t('editCommunity.noPermissionMessage'),
                [{ text: 'OK', onPress: () => router.back() }],
            );
        }
    }, [community, canEdit, router, t]);

    const onSubmit = async (values: FormValues) => {
        if (avatarUploading || coverUploading) return;
        try {
            await update.mutateAsync({
                name: values.name.trim(),
                description: values.description?.trim() || null,
                visibility: values.visibility,
                ...(dirtyFields.avatar_key ? { avatar_key: values.avatar_key ?? null } : {}),
                ...(dirtyFields.cover_key ? { cover_key: values.cover_key ?? null } : {}),
            });
            Alert.alert(t('editCommunity.successTitle'), t('editCommunity.successMessage'));
            router.back();
        } catch (error: any) {
            const validationErrors = error?.response?.data?.errors;
            const message =
                error?.response?.data?.message ||
                t('editCommunity.updateError');
            if (validationErrors) {
                Alert.alert(
                    t('createCommunity.validationError'),
                    Object.values(validationErrors).flat().join('\n'),
                );
            } else {
                Alert.alert(t('createCommunity.errorTitle'), message);
            }
        }
    };

    if (communityQuery.isError) {
        return <SafeAreaView style={styles.centered}><Text>{t('community.loadError')}</Text><Button title={t('common.back')} onPress={() => router.back()} /></SafeAreaView>;
    }

    if (communityQuery.isLoading || !community) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={c.brand} />
            </View>
        );
    }

    if (!canEdit) {
        return null;
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader back title={t('editCommunity.title')} size="compact" />

            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <Controller
                        control={control}
                        name="name"
                        render={({ field: { value, onChange, onBlur } }) => (
                            <FormTextField
                                label={t('createCommunity.nameLabel')}
                                value={value}
                                onChangeText={onChange}
                                onBlur={onBlur}
                                errors={errors.name ? [errors.name.message!] : []}
                            />
                        )}
                    />

                    <Controller
                        control={control}
                        name="description"
                        render={({ field: { value, onChange, onBlur } }) => (
                            <FormTextField
                                label={t('createCommunity.descriptionLabel')}
                                value={value ?? ''}
                                onChangeText={onChange}
                                onBlur={onBlur}
                                multiline
                                numberOfLines={4}
                                style={styles.textArea}
                                errors={
                                    errors.description
                                        ? [errors.description.message!]
                                        : []
                                }
                            />
                        )}
                    />

                    <Text style={styles.sectionLabel}>{t('createCommunity.visibility')}</Text>
                    <Controller
                        control={control}
                        name="visibility"
                        render={({ field: { value, onChange } }) => (
                            <View style={styles.visibilityGroup}>
                                {VISIBILITY_OPTIONS.map((option) => {
                                    const selected = value === option.value;
                                    return (
                                        <TouchableOpacity
                                            key={option.value}
                                            style={[
                                                styles.visibilityCard,
                                                selected && styles.visibilityCardSelected,
                                            ]}
                                            onPress={() => onChange(option.value)}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.visibilityCardHeader}>
                                                <Text style={styles.visibilityTitle}>
                                                    {visibilityLabel(option.value)}
                                                </Text>
                                                <VisibilityBadge
                                                    visibility={option.value}
                                                    size="sm"
                                                />
                                            </View>
                                            <Text style={styles.visibilitySubtitle}>
                                                {t(option.subtitleKey)}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}
                    />

                    <Text style={styles.sectionLabel}>{t('createCommunity.imagesLabel')}</Text>
                    <ImagePickerField
                        label={t('createCommunity.avatarLabel')}
                        purpose="community_avatar"
                        community={slug}
                        currentUrl={community?.avatar_url}
                        shape="avatar"
                        onUploadingChange={setAvatarUploading}
                        onChange={(key) => setValue('avatar_key', key, { shouldDirty: true })}
                    />
                    <ImagePickerField
                        label={t('createCommunity.coverLabel')}
                        purpose="community_cover"
                        community={slug}
                        currentUrl={community?.cover_image_url}
                        onUploadingChange={setCoverUploading}
                        onChange={(key) => setValue('cover_key', key, { shouldDirty: true })}
                    />
                    <Button
                        title={t('editCommunity.submit')}
                        style={styles.submitButton}
                        // The submit handler owns its own error path; the
                        // wrapper keeps the touch handler's event out of it.
                        onPress={() => {
                            void handleSubmit(onSubmit)();
                        }}
                        loading={update.isPending}
                        disabled={!isDirty || avatarUploading || coverUploading}
                    />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    flex: { flex: 1 },
    centered: {
        flex: 1,
        backgroundColor: c.background,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        paddingHorizontal: spacing.screen,
        paddingBottom: spacing['4xl'],
    },
    intro: {
        ...textStyles.paragraphMedium,
        color: c.textSecondary,
        marginBottom: spacing.xl,
    },
    textArea: {
        minHeight: 112,
        paddingTop: spacing.md,
        paddingBottom: spacing.md,
        textAlignVertical: 'top',
    },
    sectionLabel: {
        ...textStyles.labelSmall,
        color: c.textPrimary,
        marginTop: spacing.sm,
        marginBottom: spacing.sm,
    },
    visibilityGroup: { gap: spacing.sm, marginBottom: spacing.lg },
    // Base's selection tile: a flat gray card that takes a 2px brand rule when chosen.
    visibilityCard: {
        borderWidth: 2,
        borderColor: c.surfaceMuted,
        backgroundColor: c.surfaceMuted,
        borderRadius: radii.md,
        padding: spacing.lg,
    },
    visibilityCardSelected: {
        borderColor: c.brand,
        backgroundColor: c.surface,
    },
    visibilityCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        marginBottom: spacing.xs,
    },
    visibilityTitle: { ...textStyles.labelMedium, color: c.textPrimary, flexShrink: 1 },
    visibilitySubtitle: { ...textStyles.paragraphSmall, color: c.textSecondary },
    submitButton: {
        marginTop: spacing.xl,
    },
});
