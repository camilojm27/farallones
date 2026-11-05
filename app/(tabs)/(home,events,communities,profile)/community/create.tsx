import React, { useMemo, useRef, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import FormTextField from '../../../../components/FormTextField';
import { VisibilityBadge } from '../../../../components/VisibilityBadge';
import { useCreateCommunity, useUpdateCommunity, useSaveCommunityImages } from '../../../../hooks/useCommunity';
import { visibilityLabel } from '../../../../utils/labels';
import type { CommunityVisibility } from '../../../../types';
import { useThemedStyles } from '../../../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../../../theme';
import { Button, ScreenHeader } from '../../../../components/ui';
import { textStyles } from '../../../../constants/typography';
import { spacing } from '../../../../constants/spacing';
import { radii } from '../../../../constants/radii';
import { ImagePickerField } from '../../../../components/ImagePickerField';
import { MediaService } from '../../../../services/MediaService';
import type { PreparedImage } from '../../../../hooks/useImageUpload';

type FormValues = {
    name: string;
    description?: string;
    visibility: CommunityVisibility;
};

const VISIBILITY_OPTIONS: { value: CommunityVisibility; subtitleKey: string }[] = [
    { value: 'public_request', subtitleKey: 'createCommunity.publicSubtitle' },
    { value: 'private_invite', subtitleKey: 'createCommunity.privateSubtitle' },
];

export default function CreateCommunityScreen() {
  const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const { t } = useTranslation();
    const create = useCreateCommunity();
    const attachImages = useSaveCommunityImages();
    const [createdSlug, setCreatedSlug] = useState<string>();
    const update = useUpdateCommunity(createdSlug ?? '');
    const savedSlug = useRef<string | undefined>(undefined);
    const submitLock = useRef(false);
    const [submitting, setSubmitting] = useState(false);
    const [avatar, setAvatar] = useState<PreparedImage | null>(null);
    const [cover, setCover] = useState<PreparedImage | null>(null);
    const [avatarPreparing, setAvatarPreparing] = useState(false);
    const [coverPreparing, setCoverPreparing] = useState(false);

    const schema = useMemo(
        () =>
            z.object({
                name: z
                    .string()
                    .min(2, t('createCommunity.vNameMin'))
                    .max(120, t('createCommunity.vNameMax')),
                description: z
                    .string()
                    .max(5000, t('createCommunity.vTooLong'))
                    .optional()
                    .or(z.literal('')),
                visibility: z.enum(['public_request', 'private_invite']),
            }),
        [t]
    );

    const {
        control,
        handleSubmit,
        formState: { errors },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: '',
            description: '',
            visibility: 'public_request',
        },
    });

    const onSubmit = async (values: FormValues) => {
        if (submitLock.current || avatarPreparing || coverPreparing) return;
        submitLock.current = true;
        setSubmitting(true);
        try {
            const payload = {
                name: values.name.trim(),
                description: values.description?.trim() || null,
                visibility: values.visibility,
            };
            const community = savedSlug.current
                ? await update.mutateAsync(payload)
                : await create.mutateAsync(payload);
            savedSlug.current = community.slug;
            setCreatedSlug(community.slug);
            // Media keys require an existing community, so stage the photos
            // locally and attach them after creation.
            const media: { avatar_key?: string; cover_key?: string } = {};
            for (const [purpose, image, field] of [
                ['community_avatar', avatar, 'avatar_key'],
                ['community_cover', cover, 'cover_key'],
            ] as const) {
                if (!image) continue;
                const signed = await MediaService.sign({ purpose, community: community.slug, content_type: image.contentType, byte_size: image.byteSize });
                media[field] = await MediaService.upload(signed, image.uri, image.contentType);
            }
            if (Object.keys(media).length) {
                // The slug is returned by create; the update hook will bind it
                // on retries, while this first attachment supplies it directly.
                await attachImages.mutateAsync({ slug: community.slug, payload: media });
            }
            router.replace(`/community/${community.slug}`);
        } catch (error: any) {
            const validationErrors = error?.response?.data?.errors;
            const message =
                error?.response?.data?.message ||
                t('createCommunity.createError');
            if (validationErrors) {
                Alert.alert(
                    t('createCommunity.validationError'),
                    Object.values(validationErrors).flat().join('\n'),
                );
            } else {
                Alert.alert(t('createCommunity.errorTitle'), message);
            }
        } finally {
            submitLock.current = false;
            setSubmitting(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader back title={t('createCommunity.title')} size="compact" />

            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <Text style={styles.intro}>{t('createCommunity.intro')}</Text>

                    <Controller
                        control={control}
                        name="name"
                        render={({ field: { value, onChange, onBlur } }) => (
                            <FormTextField
                                label={t('createCommunity.nameLabel')}
                                placeholder={t('createCommunity.namePlaceholder')}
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
                                placeholder={t('createCommunity.descriptionPlaceholder')}
                                value={value ?? ''}
                                onChangeText={onChange}
                                onBlur={onBlur}
                                multiline
                                numberOfLines={4}
                                style={styles.textArea}
                                errors={
                                    errors.description ? [errors.description.message!] : []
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
                    <ImagePickerField label={t('createCommunity.avatarLabel')} purpose="community_avatar" shape="avatar" onPreparedChange={setAvatar} onUploadingChange={setAvatarPreparing} onChange={() => {}} />
                    <ImagePickerField label={t('createCommunity.coverLabel')} purpose="community_cover" onPreparedChange={setCover} onUploadingChange={setCoverPreparing} onChange={() => {}} />
                    <Button
                        title={t('createCommunity.submit')}
                        icon="add-circle-outline"
                        style={styles.submitButton}
                        // The submit handler owns its own error path; the
                        // wrapper keeps the touch handler's event out of it.
                        onPress={() => {
                            void handleSubmit(onSubmit)();
                        }}
                        loading={submitting}
                        disabled={avatarPreparing || coverPreparing}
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
