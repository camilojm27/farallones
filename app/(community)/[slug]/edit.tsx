import React, { useEffect } from 'react';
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
import { COLORS } from '../../../constants/Colors';
import FormTextField from '../../../components/FormTextField';
import { VisibilityBadge } from '../../../components/VisibilityBadge';
import { useCommunity, useUpdateCommunity } from '../../../hooks/useCommunity';
import type { CommunityVisibility } from '../../../types';

const schema = z.object({
    name: z.string().min(2, 'Mínimo 2 caracteres').max(120, 'Máximo 120 caracteres'),
    description: z.string().max(5000, 'Demasiado largo').optional().or(z.literal('')),
    visibility: z.enum(['public_request', 'private_invite']),
    avatar_url: z.string().url('Debe ser una URL válida').optional().or(z.literal('')),
    cover_image_url: z
        .string()
        .url('Debe ser una URL válida')
        .optional()
        .or(z.literal('')),
});

type FormValues = z.infer<typeof schema>;

const VISIBILITY_OPTIONS: {
    value: CommunityVisibility;
    title: string;
    subtitle: string;
}[] = [
    {
        value: 'public_request',
        title: 'Pública',
        subtitle: 'Cualquiera puede ver y solicitar unirse',
    },
    {
        value: 'private_invite',
        title: 'Por invitación',
        subtitle: 'Sólo personas con invitación pueden ver y unirse',
    },
];

export default function EditCommunityScreen() {
    const router = useRouter();
    const { slug } = useLocalSearchParams<{ slug: string }>();
    const communityQuery = useCommunity(slug);
    const update = useUpdateCommunity(slug ?? '');

    const community = communityQuery.data;
    const canEdit = !!community?.viewer?.is_owner;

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
                'Sin permiso',
                'No puedes editar esta comunidad.',
                [{ text: 'OK', onPress: () => router.back() }],
            );
        }
    }, [community, canEdit, router]);

    const onSubmit = async (values: FormValues) => {
        try {
            await update.mutateAsync({
                name: values.name.trim(),
                description: values.description?.trim() || null,
                visibility: values.visibility,
                avatar_url: values.avatar_url?.trim() || null,
                cover_image_url: values.cover_image_url?.trim() || null,
            });
            Alert.alert('Listo', 'Comunidad actualizada.');
            router.back();
        } catch (error: any) {
            const validationErrors = error?.response?.data?.errors;
            const message =
                error?.response?.data?.message ||
                'No se pudo actualizar la comunidad.';
            if (validationErrors) {
                Alert.alert(
                    'Error de validación',
                    Object.values(validationErrors).flat().join('\n'),
                );
            } else {
                Alert.alert('Error', message);
            }
        }
    };

    if (communityQuery.isLoading || !community) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={COLORS.primary} />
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
                    accessibilityLabel="Volver"
                >
                    <Ionicons name="arrow-back" size={22} color={COLORS.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Editar comunidad</Text>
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
                                label="Nombre *"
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
                                label="Descripción"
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

                    <Text style={styles.sectionLabel}>Visibilidad</Text>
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
                                                    {option.title}
                                                </Text>
                                                <VisibilityBadge
                                                    visibility={option.value}
                                                    size="sm"
                                                />
                                            </View>
                                            <Text style={styles.visibilitySubtitle}>
                                                {option.subtitle}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}
                    />

                    <Text style={styles.sectionLabel}>Imágenes (opcional)</Text>
                    <Controller
                        control={control}
                        name="avatar_url"
                        render={({ field: { value, onChange, onBlur } }) => (
                            <FormTextField
                                label="Avatar (URL)"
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
                                label="Portada (URL)"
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
                        onPress={handleSubmit(onSubmit)}
                        disabled={update.isPending || !isDirty}
                        activeOpacity={0.85}
                    >
                        {update.isPending ? (
                            <ActivityIndicator color={COLORS.primary} />
                        ) : (
                            <Text style={styles.submitText}>Guardar cambios</Text>
                        )}
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    flex: { flex: 1 },
    centered: {
        flex: 1,
        backgroundColor: COLORS.background,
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
        backgroundColor: 'rgba(107, 76, 154, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerSpacer: { width: 40 },
    headerTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.text },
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
        color: COLORS.text,
        marginTop: 8,
        marginBottom: 12,
    },
    visibilityGroup: { gap: 12, marginBottom: 16 },
    visibilityCard: {
        borderWidth: 1,
        borderColor: COLORS.lightGray,
        backgroundColor: COLORS.white,
        borderRadius: 16,
        padding: 16,
    },
    visibilityCardSelected: {
        borderColor: COLORS.primary,
        backgroundColor: 'rgba(107, 76, 154, 0.06)',
    },
    visibilityCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    visibilityTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
    visibilitySubtitle: { fontSize: 13, color: COLORS.gray, lineHeight: 18 },
    submitButton: {
        marginTop: 28,
        backgroundColor: COLORS.secondary,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: COLORS.secondary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 6,
    },
    submitDisabled: {
        backgroundColor: COLORS.lightGray,
        shadowOpacity: 0,
        elevation: 0,
    },
    submitText: { color: COLORS.primary, fontSize: 17, fontWeight: 'bold' },
});
