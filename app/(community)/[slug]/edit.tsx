import React, { useEffect, useMemo } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import FormTextField from '../../../components/FormTextField';
import { VisibilityBadge } from '../../../components/VisibilityBadge';
import { useCommunity, useUpdateCommunity } from '../../../hooks/useCommunity';
import { visibilityLabel } from '../../../utils/labels';
import type { CommunityVisibility } from '../../../types';
import { useThemedStyles } from '../../../hooks/useThemedStyles';
import { useTheme } from '../../../hooks/useTheme';
import type { ThemeTokens } from '../../../theme';

type FormValues = {
    name: string;
    description?: string;
    visibility: CommunityVisibility;
    avatar_url?: string;
    cover_image_url?: string;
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
    const canEdit = !!community?.viewer?.is_owner;

    const schema = useMemo(
        () =>
            z.object({
                name: z.string().min(2, t('createCommunity.vNameMin')).max(120, t('createCommunity.vNameMax')),
                description: z.string().max(5000, t('createCommunity.vTooLong')).optional().or(z.literal('')),
                visibility: z.enum(['public_request', 'private_invite']),
                avatar_url: z.string().url(t('createCommunity.vInvalidUrl')).optional().or(z.literal('')),
                cover_image_url: z.string().url(t('createCommunity.vInvalidUrl')).optional().or(z.literal('')),
            }),
        [t]
    );

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: '',
            description: '',
            visibility: 'public_request',
            avatar_url: '',
            cover_image_url: '',
        },
    });

    useEffect(() => {
        if (community) {
            reset({
                name: community.name ?? '',
                description: community.description ?? '',
                visibility: community.visibility,
                avatar_url: community.avatar_url ?? '',
                cover_image_url: community.cover_image_url ?? '',
            });
        }
    }, [community, reset]);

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
        try {
            await update.mutateAsync({
                name: values.name.trim(),
                description: values.description?.trim() || null,
                visibility: values.visibility,
                avatar_url: values.avatar_url?.trim() || null,
                cover_image_url: values.cover_image_url?.trim() || null,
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
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.back()}
                    accessibilityLabel={t('common.back')}
                >
                    <Ionicons name="arrow-back" size={22} color={c.brand} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t('editCommunity.title')}</Text>
                <View style={styles.headerSpacer} />
            </View>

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
                                            activeOpacity={0.85}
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
                    <Controller
                        control={control}
                        name="avatar_url"
                        render={({ field: { value, onChange, onBlur } }) => (
                            <FormTextField
                                label={t('createCommunity.avatarLabel')}
                                placeholder="https://..."
                                value={value ?? ''}
                                onChangeText={onChange}
                                onBlur={onBlur}
                                keyboardType="url"
                                errors={
                                    errors.avatar_url
                                        ? [errors.avatar_url.message!]
                                        : []
                                }
                            />
                        )}
                    />
                    <Controller
                        control={control}
                        name="cover_image_url"
                        render={({ field: { value, onChange, onBlur } }) => (
                            <FormTextField
                                label={t('createCommunity.coverLabel')}
                                placeholder="https://..."
                                value={value ?? ''}
                                onChangeText={onChange}
                                onBlur={onBlur}
                                keyboardType="url"
                                errors={
                                    errors.cover_image_url
                                        ? [errors.cover_image_url.message!]
                                        : []
                                }
                            />
                        )}
                    />

                    <TouchableOpacity
                        style={[
                            styles.submitButton,
                            (update.isPending || !isDirty) && styles.submitDisabled,
                        ]}
                        // The submit handler owns its own error path; the
                        // wrapper keeps the touch handler's event out of it.
                        onPress={() => {
                            void handleSubmit(onSubmit)();
                        }}
                        disabled={update.isPending || !isDirty}
                        activeOpacity={0.85}
                    >
                        {update.isPending ? (
                            <ActivityIndicator color={c.brand} />
                        ) : (
                            <Text style={styles.submitText}>{t('editCommunity.submit')}</Text>
                        )}
                    </TouchableOpacity>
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
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: c.brandSubtleStrong,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerSpacer: { width: 40 },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: c.textPrimary },
    content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 60 },
    textArea: {
        height: 100,
        paddingTop: 12,
        paddingBottom: 12,
        textAlignVertical: 'top',
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: c.textPrimary,
        marginTop: 8,
        marginBottom: 12,
    },
    visibilityGroup: { gap: 12, marginBottom: 16 },
    visibilityCard: {
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.surface,
        borderRadius: 16,
        padding: 16,
    },
    visibilityCardSelected: {
        borderColor: c.brand,
        backgroundColor: c.brandSubtle,
    },
    visibilityCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    visibilityTitle: { fontSize: 16, fontWeight: '700', color: c.textPrimary },
    visibilitySubtitle: { fontSize: 13, color: c.textSecondary, lineHeight: 18 },
    submitButton: {
        marginTop: 28,
        backgroundColor: c.highlight,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: c.highlight,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    submitDisabled: {
        backgroundColor: c.border,
        shadowOpacity: 0,
        elevation: 0,
    },
    submitText: { color: c.brand, fontSize: 17, fontWeight: 'bold' },
});
