import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useCreateCommunity, useUpdateCommunity, useSaveCommunityImages } from '../../../../hooks/useCommunity';
import { useThemedStyles } from '../../../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../../../theme';
import { ConfirmSheet, IconButton, Notice, useToast } from '../../../../components/ui';
import { ProgressMarks, StepFooter } from '../../../../components/eventForm/StepChrome';
import { DISPLAY_MAX_FONT_SCALE, textStyles } from '../../../../constants/typography';
import { spacing } from '../../../../constants/spacing';
import { ImagePickerField } from '../../../../components/ImagePickerField';
import { AccessChoice, NameFields } from '../../../../components/communityForm/CommunityFields';
import { CommunityPreview } from '../../../../components/communityForm/CommunityPreview';
import { communitySchema, serverErrorMessage, type CommunityFormValues } from '../../../../components/communityForm/schema';
import { MediaService } from '../../../../services/MediaService';
import type { PreparedImage } from '../../../../hooks/useImageUpload';

type Step = 1 | 2 | 3;
const QUESTION_KEYS = ['createCommunity.question1', 'createCommunity.question2', 'createCommunity.question3'] as const;
const HINT_KEYS = ['createCommunity.next2', 'createCommunity.next3', 'createCommunity.nextCreate'] as const;

/** A stable sky for the preview while the community has no id yet. */
function seedFrom(text: string): number {
    let n = 0;
    for (let i = 0; i < text.length; i += 1) n = (n * 31 + text.charCodeAt(i)) | 0;
    return Math.abs(n);
}

/**
 * Creating a community, in the step-by-step pattern of "crear salida": one
 * question per step, "Continuar" in Noche, and Alba only on the last step.
 */
export default function CreateCommunityScreen() {
    const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const toast = useToast();
    const { t } = useTranslation();
    const create = useCreateCommunity();
    const attachImages = useSaveCommunityImages();
    const [createdSlug, setCreatedSlug] = useState<string>();
    const update = useUpdateCommunity(createdSlug ?? '');
    const savedSlug = useRef<string | undefined>(undefined);
    const submitLock = useRef(false);
    const scrollRef = useRef<{ scrollTo: (options: { y: number; animated: boolean }) => void }>(null);
    const [step, setStep] = useState<Step>(1);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [discardOpen, setDiscardOpen] = useState(false);
    const [avatar, setAvatar] = useState<PreparedImage | null>(null);
    const [cover, setCover] = useState<PreparedImage | null>(null);
    const [avatarPreparing, setAvatarPreparing] = useState(false);
    const [coverPreparing, setCoverPreparing] = useState(false);

    const schema = useMemo(() => communitySchema(t), [t]);
    const {
        control,
        handleSubmit,
        trigger,
        formState: { errors, isDirty },
    } = useForm<CommunityFormValues>({
        resolver: zodResolver(schema),
        defaultValues: { name: '', description: '', visibility: 'public_request' },
    });
    const name = useWatch({ control, name: 'name' }) ?? '';
    const dirty = isDirty || !!avatar || !!cover;
    const busy = submitting || avatarPreparing || coverPreparing;

    const goTo = (next: Step) => {
        setStep(next);
        scrollRef.current?.scrollTo({ y: 0, animated: false });
    };

    const handleNext = async () => {
        if (step === 1 && !(await trigger(['name', 'description']))) return;
        if (step < 3) goTo((step + 1) as Step);
    };

    const handleClose = () => {
        if (dirty && !submitting) setDiscardOpen(true);
        else router.back();
    };

    const handleBack = () => {
        if (step > 1) goTo((step - 1) as Step);
        else handleClose();
    };

    // Android hardware back steps back through the flow before leaving it.
    useEffect(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            if (discardOpen) return false;
            handleBack();
            return true;
        });
        return () => sub.remove();
    });

    const onSubmit = async (values: CommunityFormValues) => {
        if (submitLock.current || avatarPreparing || coverPreparing) return;
        submitLock.current = true;
        setSubmitting(true);
        setSubmitError('');
        try {
            const payload = {
                name: values.name.trim(),
                description: values.description?.trim() || null,
                visibility: values.visibility,
            };
            const community = savedSlug.current
                ? await update.mutateAsync(payload)
                : await create.mutateAsync(payload);
            // Keep the slug at once: a failed image upload can be retried
            // without creating a second community.
            savedSlug.current = community.slug;
            setCreatedSlug(community.slug);
            // Media keys require an existing community, so the photos were
            // staged locally and are attached now.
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
                await attachImages.mutateAsync({ slug: community.slug, payload: media });
            }
            toast.show(t('createCommunity.created', { name: community.name }));
            router.replace(`/community/${community.slug}`);
        } catch (error: any) {
            setSubmitError(serverErrorMessage(error, t('createCommunity.createError')));
        } finally {
            submitLock.current = false;
            setSubmitting(false);
        }
    };

    const submit = () => {
        // A field that fails on the last step lives on step 1: go show it.
        void handleSubmit(onSubmit, () => goTo(1))();
    };

    const lastStep = step === 3;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.topBar}>
                <IconButton
                    icon={step > 1 ? 'arrow-back' : 'close'}
                    variant="plain"
                    size={48}
                    onPress={handleBack}
                    accessibilityLabel={step > 1 ? t('createCommunity.previousStep') : t('createCommunity.closeForm')}
                />
            </View>
            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    ref={(node) => { scrollRef.current = node; }}
                    style={styles.flex}
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.head}>
                        <ProgressMarks step={step} />
                        <Text style={styles.question} accessibilityRole="header" maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}>
                            {t(QUESTION_KEYS[step - 1])}
                        </Text>
                    </View>

                    {/* Every step stays mounted so the pickers keep their state. */}
                    <View style={step === 1 ? styles.step : styles.hidden}>
                        <NameFields control={control} errors={errors} withPlaceholders />
                    </View>
                    <View style={step === 2 ? styles.step : styles.hidden}>
                        <AccessChoice control={control} />
                    </View>
                    <View style={step === 3 ? styles.step : styles.hidden}>
                        <CommunityPreview
                            name={name.trim()}
                            coverUri={cover?.uri ?? null}
                            avatarUri={avatar?.uri ?? null}
                            seed={seedFrom(name.trim())}
                        />
                        <ImagePickerField
                            label={t('createCommunity.coverLabel')}
                            purpose="community_cover"
                            onPreparedChange={setCover}
                            onUploadingChange={setCoverPreparing}
                            onChange={() => {}}
                        />
                        <ImagePickerField
                            label={t('createCommunity.avatarLabel')}
                            purpose="community_avatar"
                            shape="avatar"
                            onPreparedChange={setAvatar}
                            onUploadingChange={setAvatarPreparing}
                            onChange={() => {}}
                        />
                    </View>

                    {submitError ? <Notice kind="negative" message={submitError} /> : null}
                </ScrollView>
                <SafeAreaView edges={['bottom']}>
                    <StepFooter
                        hint={t(HINT_KEYS[step - 1])}
                        primaryTitle={lastStep ? t('createCommunity.submit') : t('common.continue')}
                        primaryVariant={lastStep ? 'primary' : 'inverse'}
                        onPrimary={lastStep ? submit : () => void handleNext()}
                        loading={lastStep && submitting}
                        disabled={busy}
                        onBack={step > 1 ? handleBack : undefined}
                    />
                </SafeAreaView>
            </KeyboardAvoidingView>

            <ConfirmSheet
                visible={discardOpen}
                onClose={() => setDiscardOpen(false)}
                title={t('createCommunity.discardTitle')}
                message={t('createCommunity.discardBody')}
                confirmLabel={t('createCommunity.discardConfirm')}
                confirmVariant="danger"
                onConfirm={() => {
                    setDiscardOpen(false);
                    router.back();
                }}
            />
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: c.background },
        flex: { flex: 1 },
        topBar: { flexDirection: 'row', paddingLeft: spacing.xs },
        content: { paddingHorizontal: spacing.screen, paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.lg },
        head: { gap: spacing.md, marginBottom: spacing.sm },
        question: { ...textStyles.headingMedium, color: c.textPrimary },
        step: { gap: spacing.lg },
        hidden: { display: 'none' },
    });
