import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    BackHandler,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import FormTextField from '../../../../../../components/FormTextField';
import { ToggleRow } from '../../../../../../components/ToggleRow';
import { useEvent, useSaveEvent, usePublishEvent } from '../../../../../../hooks/useEvent';
import { MediaService } from '../../../../../../services/MediaService';
import { useCommunity, useCommunityEvents } from '../../../../../../hooks/useCommunity';
import type { PreparedImage } from '../../../../../../hooks/useImageUpload';
import i18n from '../../../../../../i18n';
import {
    EVENT_DIFFICULTIES,
    type EventDetail,
    type EventDifficulty,
    type EventFormPayload,
    type EventMode,
    type EventRegistrationPolicy,
    type EventVisibility,
} from '../../../../../../types';
import { useThemedStyles } from '../../../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../../../theme';
import { ImagePickerField } from '../../../../../../components/ImagePickerField';
import { Button, ListItem, Sheet } from '../../../../../../components/ui';
import { Icon, type IconName } from '../../../../../../components/ui/Icon';
import { DateBlock } from '../../../../../../components/brand';
import { ProgressMarks, StepFooter, StepTopBar } from '../../../../../../components/eventForm/StepChrome';
import { SelectCards } from '../../../../../../components/eventForm/SelectCard';
import { WheelPickerModal } from '../../../../../../components/eventForm/WheelPickerModal';
import { PhraseDraftCard, phraseDraftSupported } from '../../../../../../components/eventForm/PhraseDraftCard';
import type { EventDraft } from '../../../../../../lib/ai/eventDraft';
import { difficultyLabel } from '../../../../../../utils/labels';
import { DISPLAY_MAX_FONT_SCALE, fonts, textStyles } from '../../../../../../constants/typography';
import { spacing } from '../../../../../../constants/spacing';
import { radii } from '../../../../../../constants/radii';
import {
    composeIso,
    copyFromEvent,
    defaultEnd,
    dayOffset,
    firstInvalidStep,
    formatDayBlock,
    formatTimeOfDay,
    splitIso,
    validateStep,
    type CopySource,
    type DayParts,
    type FormStep,
    type StepErrors,
    type StepValues,
    type TimeParts,
} from '../../../../../../utils/eventForm';

const MODE_META: { value: EventMode; titleKey: string; icon: IconName }[] = [
    { value: 'in_person', titleKey: 'eventForm.modeInPerson', icon: 'walk-outline' },
    { value: 'virtual', titleKey: 'eventForm.modeVirtual', icon: 'videocam-outline' },
    { value: 'hybrid', titleKey: 'eventForm.modeHybrid', icon: 'git-merge-outline' },
];

const STEP_QUESTION_KEYS = ['eventForm.question1', 'eventForm.question2', 'eventForm.question3'] as const;
const MAX_REPEAT_CHIPS = 5;

// ===========================================================================
// Screen
// ===========================================================================

export default function EventFormScreen() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const params = useLocalSearchParams<{ slug: string; event?: string }>();
    const router = useRouter();
    const communitySlug = params.slug;
    const editSlug = params.event;
    const isEdit = !!editSlug;
    const eventQuery = useEvent(editSlug);
    const communityQuery = useCommunity(communitySlug);
    const { t } = useTranslation();

    if (communityQuery.isLoading || (isEdit && eventQuery.isLoading)) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={c.brand} />
            </View>
        );
    }

    if (communityQuery.isError || (isEdit && eventQuery.isError)) {
        return <SafeAreaView style={styles.centered}><Text>{t('event.loadError')}</Text><Button title={t('common.back')} onPress={() => router.back()} /></SafeAreaView>;
    }
    if (isEdit ? !eventQuery.data?.viewer?.can_edit : !communityQuery.data?.viewer?.can_create_events) {
        return <SafeAreaView style={styles.centered}><Text>{t('editCommunity.noPermissionMessage')}</Text><Button title={t('common.back')} onPress={() => router.back()} /></SafeAreaView>;
    }

    return (
        <EventForm
            key={editSlug ?? '_new'}
            communitySlug={communitySlug}
            editSlug={editSlug}
            isEdit={isEdit}
            event={eventQuery.data}
        />
    );
}


type PickerTarget = 'day' | 'start' | 'end' | null;

function EventForm({
    communitySlug,
    editSlug,
    isEdit,
    event,
}: {
    communitySlug: string;
    editSlug: string | undefined;
    isEdit: boolean;
    event: EventDetail | undefined;
}) {
    const { tokens: c } = useTheme();
    const styles = useThemedStyles(makeStyles);
    const router = useRouter();
    const { t } = useTranslation();
    const language: string | undefined = i18n.language;
    const saveEvent = useSaveEvent(communitySlug);
    const savedSlug = useRef<string | undefined>(editSlug);
    const scrollRef = useRef<{ scrollTo: (options: { y: number; animated: boolean }) => void }>(null);
    const [preparedCover, setPreparedCover] = useState<PreparedImage | null>(null);
    const [coverUploading, setCoverUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const submitLock = useRef(false);
    const publishEvent = usePublishEvent(communitySlug);
    const previousEvents = useCommunityEvents(isEdit ? undefined : communitySlug);

    const visibilityOptions = [
        { value: 'members_only', title: t('eventForm.visMembersTitle'), subtitle: t('eventForm.visMembersSub') },
        { value: 'public_with_community_membership', title: t('eventForm.visPublicMembTitle'), subtitle: t('eventForm.visPublicMembSub') },
        { value: 'public_open', title: t('eventForm.visOpenTitle'), subtitle: t('eventForm.visOpenSub') },
    ];
    const policyOptions = [
        { value: 'auto', title: t('eventForm.policyAutoTitle'), subtitle: t('eventForm.policyAutoSub') },
        { value: 'requires_approval', title: t('eventForm.policyApprovalTitle'), subtitle: t('eventForm.policyApprovalSub') },
    ];

    const initialStart = splitIso(event?.starts_at);
    const initialEnd = splitIso(event?.ends_at);

    const [step, setStep] = useState<FormStep>(1);
    const [title, setTitle] = useState(event?.title ?? '');
    const [description, setDescription] = useState(event?.description ?? '');
    const [coverKey, setCoverKey] = useState<string | null | undefined>(undefined);
    const [mode, setMode] = useState<EventMode>((event?.mode as EventMode) ?? 'in_person');
    const [locationName, setLocationName] = useState(event?.location?.name ?? '');
    const [locationAddress, setLocationAddress] = useState(event?.location?.address ?? '');
    const [virtualUrl, setVirtualUrl] = useState(event?.virtual_url ?? '');
    const [day, setDay] = useState<DayParts | null>(initialStart?.day ?? null);
    const [startTime, setStartTime] = useState<TimeParts | null>(initialStart?.time ?? null);
    const [endTime, setEndTime] = useState<TimeParts | null>(initialEnd?.time ?? null);
    const [endDayOffset, setEndDayOffset] = useState(
        initialStart && initialEnd ? Math.max(0, dayOffset(initialStart.day, initialEnd.day)) : 0,
    );
    const [visibility, setVisibility] = useState<EventVisibility>((event?.visibility as EventVisibility) ?? 'members_only');
    const [registrationPolicy, setRegistrationPolicy] = useState<EventRegistrationPolicy>(event?.registration_policy ?? 'auto');
    const [autoInvite, setAutoInvite] = useState(!!event?.auto_invite_to_community_on_register);
    const [capacityEnabled, setCapacityEnabled] = useState(event?.capacity != null);
    const [capacity, setCapacity] = useState(event?.capacity != null ? String(event.capacity) : '');
    const [allowWaitlist, setAllowWaitlist] = useState(!!event?.allow_waitlist);
    const [requiresTransport, setRequiresTransport] = useState(!!event?.requires_transport);
    const [difficulty, setDifficulty] = useState<EventDifficulty | null>(event?.difficulty ?? null);
    const [equipment, setEquipment] = useState(event?.equipment ?? '');
    const [errors, setErrors] = useState<StepErrors>({});
    const [picker, setPicker] = useState<PickerTarget>(null);
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [discardOpen, setDiscardOpen] = useState(false);

    const status = event?.status;
    const isDraft = !isEdit || status === 'draft';
    const canPublish = isDraft && (!isEdit || !!event?.viewer?.can_publish);
    const showLocation = mode === 'in_person' || mode === 'hybrid';
    const showVirtual = mode === 'virtual' || mode === 'hybrid';
    const showAutoInvite = visibility === 'public_open';

    const startsAt = composeIso(day, startTime);
    const endsAt = composeIso(day, endTime, endDayOffset);

    const values: StepValues = { title, day, startTime, endTime, endDayOffset, mode, virtualUrl, capacityEnabled, capacity };
    const snapshot = JSON.stringify([
        title, description, mode, locationName, locationAddress, virtualUrl, startsAt, endsAt, visibility,
        registrationPolicy, autoInvite, capacityEnabled, capacity, allowWaitlist, requiresTransport,
        difficulty, equipment, coverKey ?? null, preparedCover !== null,
    ]);
    const [initialSnapshot] = useState(snapshot);
    const dirty = snapshot !== initialSnapshot;

    const recentEvents = React.useMemo(
        () =>
            [...(previousEvents.data ?? [])]
                .sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime())
                .slice(0, MAX_REPEAT_CHIPS),
        [previousEvents.data],
    );

    const translate = (errs: StepErrors): Record<string, string> =>
        Object.fromEntries(Object.entries(errs).map(([field, key]) => [field, t(key)]));

    const buildPayload = (): EventFormPayload => ({
        title: title.trim(),
        description: description.trim() || null,
        ...(coverKey !== undefined ? { cover_key: coverKey } : {}),
        mode,
        location_name: showLocation ? locationName.trim() || null : null,
        location_address: showLocation ? locationAddress.trim() || null : null,
        virtual_url: showVirtual ? virtualUrl.trim() || null : null,
        difficulty: showLocation ? difficulty : null,
        equipment: showLocation ? equipment.trim() || null : null,
        starts_at: startsAt,
        ends_at: endsAt,
        timezone: event?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        visibility,
        registration_policy: registrationPolicy,
        auto_invite_to_community_on_register: showAutoInvite ? autoInvite : false,
        capacity: capacityEnabled ? Number(capacity) : null,
        requires_transport: requiresTransport,
        allow_plus_ones: event?.allow_plus_ones ?? false,
        allow_waitlist: allowWaitlist,
    });

    const reportError = (error: any, fallback: string) => {
        const validationErrors = error?.response?.data?.errors;
        if (validationErrors) {
            Alert.alert(t('eventForm.checkData'), Object.values(validationErrors).flat().join('\n'));
        } else {
            Alert.alert(t('eventForm.errorTitle'), error?.response?.data?.message || fallback);
        }
    };

    /** Validates every step; on a problem, shows it and jumps to the step that has it. */
    const validateAll = (): boolean => {
        const first = firstInvalidStep(values);
        if (first === null) {
            setErrors({});
            return true;
        }
        setErrors(translate({ ...validateStep(1, values), ...validateStep(2, values), ...validateStep(3, values) }));
        goTo(first);
        return false;
    };

    const goTo = (next: FormStep) => {
        setStep(next);
        scrollRef.current?.scrollTo({ y: 0, animated: false });
    };

    const save = async (publish: boolean) => {
        if (submitLock.current || coverUploading || !validateAll()) return;
        submitLock.current = true;
        setSubmitting(true);
        try {
            const saved = await saveEvent.mutateAsync({ slug: savedSlug.current, payload: buildPayload() });
            // Retain the slug immediately: a failed image upload or publish can
            // be retried without creating a second event.
            savedSlug.current = saved.slug;
            if (preparedCover) {
                const signed = await MediaService.sign({
                    purpose: 'event_cover', event: saved.slug,
                    content_type: preparedCover.contentType, byte_size: preparedCover.byteSize,
                });
                const key = await MediaService.upload(signed, preparedCover.uri, preparedCover.contentType);
                await saveEvent.mutateAsync({ slug: saved.slug, payload: { cover_key: key } });
                setPreparedCover(null);
            }
            const published = publish ? await publishEvent.mutateAsync(saved.slug) : null;
            router.replace(published?.share_url ? `/event/${saved.slug}?published=1` : `/event/${saved.slug}`);
        } catch (error) {
            reportError(error, t(publish ? 'eventForm.publishError' : 'eventForm.saveError'));
        } finally {
            submitLock.current = false;
            setSubmitting(false);
        }
    };

    const busy = submitting || coverUploading;

    const handleNext = () => {
        const errs = validateStep(step, values);
        setErrors(translate(errs));
        if (Object.keys(errs).length === 0 && step < 3) goTo((step + 1) as FormStep);
    };

    const handleClose = () => {
        if (dirty) setDiscardOpen(true);
        else router.back();
    };

    const handleBack = () => {
        if (step > 1) goTo((step - 1) as FormStep);
        else handleClose();
    };

    // Android hardware back steps back through the flow before leaving it.
    useEffect(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            handleBack();
            return true;
        });
        return () => sub.remove();
    });

    const applyCopy = (source: CopySource, id: number) => {
        const copy = copyFromEvent(source);
        setCopiedId(id);
        setTitle(copy.title);
        setDescription(copy.description);
        setMode(copy.mode);
        setLocationName(copy.locationName);
        setLocationAddress(copy.locationAddress);
        setVisibility(copy.visibility);
        setRegistrationPolicy(copy.registrationPolicy);
        setCapacityEnabled(copy.capacityEnabled);
        setCapacity(copy.capacity);
        setAllowWaitlist(copy.allowWaitlist);
        setRequiresTransport(copy.requiresTransport);
        setDifficulty(copy.difficulty);
        setEquipment(copy.equipment);
        // The date stays as the user left it (empty on a fresh form).
        setStartTime(copy.startTime);
        setEndTime(copy.endTime);
        setEndDayOffset(copy.endDayOffset);
        setErrors({});
    };

    /**
     * FARA-75 — fills the form from a sentence. Only what the sentence gave
     * is written; everything else keeps what the organizer already set.
     */
    const applyDraft = (draft: EventDraft) => {
        setCopiedId(null);
        if (draft.title) setTitle(draft.title);
        if (draft.difficulty) setDifficulty(draft.difficulty);
        if (draft.day) setDay(draft.day);
        if (draft.meetingPoint) setLocationName(draft.meetingPoint);
        if (draft.equipment) setEquipment(draft.equipment);
        if (draft.capacity !== null) {
            setCapacityEnabled(true);
            setCapacity(String(draft.capacity));
        }
        if (draft.startTime) {
            setStartTime(draft.startTime);
            const end = draft.endTime ? { time: draft.endTime, offsetDays: draft.endDayOffset } : defaultEnd(draft.startTime);
            setEndTime(end.time);
            setEndDayOffset(end.offsetDays);
        }
        if (draft.meetingPoint || draft.difficulty || draft.equipment) setMode((current) => (current === 'virtual' ? 'in_person' : current));
        setErrors({});
    };

    const pickStart = (time: TimeParts) => {
        setStartTime(time);
        if (!endTime) {
            const end = defaultEnd(time);
            setEndTime(end.time);
            setEndDayOffset(end.offsetDays);
        }
        setPicker(null);
    };

    const pickEnd = (time: TimeParts) => {
        setEndTime(time);
        if (endDayOffset <= 1) {
            const overnight = startTime && time.hour * 60 + time.minute <= startTime.hour * 60 + startTime.minute;
            setEndDayOffset(overnight ? 1 : 0);
        }
        setPicker(null);
    };

    const stepError = (field: string) => (errors[field] ? [errors[field]] : []);

    const renderStep1 = () => (
        <>
            {!isEdit && phraseDraftSupported() && <PhraseDraftCard onDraft={applyDraft} />}

            {!isEdit && recentEvents.length > 0 && (
                <View style={styles.group}>
                    <Text style={styles.supportText}>{t('eventForm.repeatLabel')}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow} keyboardShouldPersistTaps="handled">
                        {recentEvents.map((past) => {
                            const selected = copiedId === past.id;
                            return (
                                <Pressable
                                    key={past.id}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected }}
                                    style={[styles.repeatChip, selected && styles.repeatChipSelected]}
                                    onPress={() => applyCopy(past as CopySource, past.id)}
                                >
                                    <Text style={[styles.repeatChipText, selected && styles.repeatChipTextSelected]} numberOfLines={1}>
                                        {past.title}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                </View>
            )}

            <FormTextField
                label={t('eventForm.titleLabel')}
                value={title}
                onChangeText={setTitle}
                placeholder={t('eventForm.titlePlaceholder')}
                errors={stepError('title')}
            />

            <View style={styles.group}>
                <Text style={styles.fieldLabel}>{t('eventForm.departLabel')}</Text>
                <View style={styles.blocksRow}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('eventForm.dayBlockA11y', { value: day ? formatDayBlock(day, language).full : t('eventForm.pickDay') })}
                        style={[styles.bigBlock, styles.dayBlock, errors.starts_at && !day ? styles.blockError : null]}
                        onPress={() => setPicker('day')}
                    >
                        <Text style={styles.dayCaption}>{day ? formatDayBlock(day, language).caption : t('eventForm.pickDay')}</Text>
                        <Text style={styles.dayNumber} maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}>
                            {day ? formatDayBlock(day, language).number : '--'}
                        </Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t('eventForm.timeBlockA11y', { value: startTime ? formatTimeOfDay(startTime, language) : t('eventForm.pickTime') })}
                        style={[styles.bigBlock, styles.timeBlock, errors.starts_at && !startTime ? styles.blockError : null]}
                        onPress={() => setPicker('start')}
                    >
                        <Text style={styles.timeCaption}>{t('eventForm.departAt')}</Text>
                        <Text
                            style={styles.timeValue}
                            maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.6}
                        >
                            {startTime ? formatTimeOfDay(startTime, language) : '--:--'}
                        </Text>
                    </Pressable>
                </View>
                {errors.starts_at ? <Text style={styles.errorText}>{errors.starts_at}</Text> : null}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('eventForm.endTimeA11y')}
                    onPress={() => setPicker('end')}
                    style={styles.endLine}
                >
                    <Text style={styles.supportText}>
                        {endTime
                            ? t(endDayOffset > 0 ? 'eventForm.returnEstimateNextDay' : 'eventForm.returnEstimate', { time: formatTimeOfDay(endTime, language) })
                            : t('eventForm.returnEmpty')}
                    </Text>
                </Pressable>
                {errors.ends_at ? <Text style={styles.errorText}>{errors.ends_at}</Text> : null}
            </View>

            {showLocation && (
                <>
                    <FormTextField
                        label={t('eventForm.meetingPoint')}
                        value={locationName}
                        onChangeText={setLocationName}
                        placeholder={t('eventForm.placePlaceholder')}
                    />
                    <FormTextField
                        label={t('eventForm.addressLabel')}
                        value={locationAddress}
                        onChangeText={setLocationAddress}
                        placeholder={t('eventForm.addressPlaceholder')}
                    />
                </>
            )}
            {showVirtual && (
                <FormTextField
                    label={mode === 'virtual' ? t('eventForm.virtualLinkRequiredLabel') : t('eventForm.virtualLinkLabel')}
                    value={virtualUrl}
                    onChangeText={setVirtualUrl}
                    placeholder="https://meet…"
                    keyboardType="url"
                    errors={stepError('virtual_url')}
                />
            )}

            <View style={styles.group}>
                <Text style={styles.fieldLabel}>{t('eventForm.modality')}</Text>
                <View style={styles.modeRow}>
                    {MODE_META.map((opt) => {
                        const selected = mode === opt.value;
                        return (
                            <Pressable
                                key={opt.value}
                                accessibilityRole="button"
                                accessibilityState={{ selected }}
                                style={[styles.modeChip, selected && styles.modeChipSelected]}
                                onPress={() => setMode(opt.value)}
                            >
                                <Icon name={opt.icon} size={18} color={selected ? c.textInverse : c.textPrimary} />
                                <Text style={[styles.modeChipText, selected && styles.modeChipTextSelected]}>{t(opt.titleKey)}</Text>
                            </Pressable>
                        );
                    })}
                </View>
            </View>

            {showLocation && (
                <View style={styles.group}>
                    <Text style={styles.fieldLabel}>{t('eventForm.difficulty')}</Text>
                    <View style={styles.modeRow}>
                        {EVENT_DIFFICULTIES.map((level) => {
                            const selected = difficulty === level;
                            return (
                                <Pressable
                                    key={level}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected }}
                                    style={[styles.modeChip, selected && styles.modeChipSelected]}
                                    // Tapping the chosen level again clears it: the field is optional.
                                    onPress={() => setDifficulty(selected ? null : level)}
                                >
                                    <Text style={[styles.modeChipText, selected && styles.modeChipTextSelected]}>{difficultyLabel(level)}</Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>
            )}
        </>
    );

    const renderStep2 = () => (
        <>
            <View style={styles.group}>
                <Text style={styles.fieldLabel}>{t('eventForm.visibility')}</Text>
                <SelectCards options={visibilityOptions} value={visibility} onChange={(v) => setVisibility(v as EventVisibility)} />
            </View>
            <View style={styles.group}>
                <Text style={styles.fieldLabel}>{t('eventForm.registration')}</Text>
                <SelectCards options={policyOptions} value={registrationPolicy} onChange={(v) => setRegistrationPolicy(v as EventRegistrationPolicy)} />
            </View>
            {showAutoInvite && (
                <ToggleRow icon="person-add-outline" label={t('eventForm.autoInvite')} hint={t('eventForm.autoInviteHint')} value={autoInvite} onChange={setAutoInvite} />
            )}
            <ToggleRow icon="people-outline" label={t('eventForm.limitCapacity')} value={capacityEnabled} onChange={setCapacityEnabled} />
            {capacityEnabled && (
                <FormTextField
                    label={t('eventForm.maxSpots')}
                    value={capacity}
                    onChangeText={setCapacity}
                    keyboardType="number-pad"
                    placeholder="20"
                    errors={stepError('capacity')}
                />
            )}
            <ToggleRow icon="time-outline" label={t('eventForm.enableWaitlist')} hint={t('eventForm.waitlistHint')} value={allowWaitlist} onChange={setAllowWaitlist} />
        </>
    );

    const whoSummary = [
        visibilityOptions.find((o) => o.value === visibility)?.title,
        capacityEnabled && capacity ? t('eventForm.summaryCapacity', { n: capacity }) : t('eventForm.summaryNoCapacity'),
    ].join(' · ');

    const renderStep3 = () => (
        <>
            <View style={styles.summaryCard}>
                <View style={styles.summaryRow}>
                    {startsAt ? <DateBlock iso={startsAt} size="row" tone="muted" /> : null}
                    <View style={styles.summaryText}>
                        <Text style={styles.summaryTitle} numberOfLines={2}>{title.trim()}</Text>
                        <Text style={styles.summarySub} numberOfLines={1}>
                            {[startTime ? formatTimeOfDay(startTime, language) : null, showLocation ? locationName.trim() : null].filter(Boolean).join(' · ')}
                        </Text>
                    </View>
                    <Button title={t('common.edit')} variant="ghost" size="small" onPress={() => goTo(1)} />
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryRow}>
                    <Text style={[styles.summarySub, styles.summaryText]}>{whoSummary}</Text>
                    <Button title={t('common.edit')} variant="ghost" size="small" onPress={() => goTo(2)} />
                </View>
            </View>

            <FormTextField
                label={t('eventForm.descriptionLabel')}
                value={description}
                onChangeText={setDescription}
                placeholder={t('eventForm.descriptionPlaceholder')}
                multiline
                numberOfLines={4}
                style={styles.textArea}
            />
            {showLocation && (
                <FormTextField
                    label={t('eventForm.equipmentLabel')}
                    value={equipment}
                    onChangeText={setEquipment}
                    placeholder={t('eventForm.equipmentPlaceholder')}
                    maxLength={500}
                    multiline
                />
            )}
            <ImagePickerField
                label={t('eventForm.coverLabel')}
                purpose="event_cover"
                event={event?.slug}
                currentUrl={event?.cover_image_url}
                onUploadingChange={setCoverUploading}
                onPreparedChange={!event ? setPreparedCover : undefined}
                onChange={setCoverKey}
            />
            <ToggleRow icon="car-outline" label={t('eventForm.coordinateTransport')} hint={t('eventForm.transportHint')} value={requiresTransport} onChange={setRequiresTransport} />
            {isEdit ? (
                <ListItem
                    leading="options-outline"
                    title={t('eventForm.configureFields')}
                    onPress={() => router.push(`/community/${communitySlug}/events/${editSlug}/field-requirements` as any)}
                />
            ) : (
                <Text style={styles.supportText}>{t('eventForm.saveFirstHint')}</Text>
            )}
        </>
    );

    const lastStep = step === 3;
    const footerHint =
        step === 1 ? t('eventForm.next2') : step === 2 ? t('eventForm.next3') : t(canPublish ? 'eventForm.nextPublish' : 'eventForm.nextSave');
    const lastTitle = canPublish ? t('eventForm.publish') : t('eventForm.saveChanges');

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <StepTopBar
                onClose={handleClose}
                saveLabel={isDraft ? t('eventForm.saveDraft') : t('eventForm.saveChanges')}
                onSave={() => save(false)}
                saveDisabled={busy}
            />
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
                            {t(STEP_QUESTION_KEYS[step - 1])}
                        </Text>
                    </View>
                    {step === 1 ? renderStep1() : step === 2 ? renderStep2() : renderStep3()}
                </ScrollView>
                <StepFooter
                    hint={footerHint}
                    primaryTitle={lastStep ? lastTitle : t('common.continue')}
                    primaryVariant={lastStep ? 'primary' : 'inverse'}
                    onPrimary={lastStep ? () => save(canPublish) : handleNext}
                    loading={lastStep && busy}
                    disabled={busy}
                    onBack={step > 1 ? handleBack : undefined}
                />
            </KeyboardAvoidingView>

            <WheelPickerModal
                kind="date"
                visible={picker === 'day'}
                title={t('eventForm.dayModalTitle')}
                value={day}
                onClose={() => setPicker(null)}
                onConfirm={(value) => { setDay(value); setPicker(null); }}
            />
            <WheelPickerModal
                kind="time"
                visible={picker === 'start'}
                title={t('eventForm.startModalTitle')}
                value={startTime}
                onClose={() => setPicker(null)}
                onConfirm={pickStart}
            />
            <WheelPickerModal
                kind="time"
                visible={picker === 'end'}
                title={t('eventForm.endModalTitle')}
                value={endTime}
                onClose={() => setPicker(null)}
                onConfirm={pickEnd}
            />

            <Sheet visible={discardOpen} onClose={() => setDiscardOpen(false)} title={t('eventForm.discardTitle')}>
                <Text style={styles.supportText}>{t('eventForm.discardBody')}</Text>
                <View style={styles.sheetActions}>
                    <Button title={t('eventForm.discardKeep')} variant="secondary" onPress={() => setDiscardOpen(false)} />
                    <Button title={t('eventForm.discardConfirm')} variant="danger" onPress={() => { setDiscardOpen(false); router.back(); }} />
                </View>
            </Sheet>
        </SafeAreaView>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        container: { flex: 1, backgroundColor: c.background },
        flex: { flex: 1 },
        centered: { flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' },
        content: { paddingHorizontal: spacing.screen, paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.lg },
        head: { gap: spacing.md, marginBottom: spacing.sm },
        question: { ...textStyles.headingMedium, color: c.textPrimary },
        group: { gap: spacing.sm },
        fieldLabel: { ...textStyles.labelSmall, color: c.textPrimary },
        supportText: { ...textStyles.paragraphSmall, color: c.textSecondary },
        errorText: { ...textStyles.paragraphXSmall, color: c.dangerText },
        textArea: { minHeight: 112, paddingTop: spacing.md, paddingBottom: spacing.md, textAlignVertical: 'top' },
        chipsRow: { gap: spacing.sm },
        repeatChip: {
            minHeight: 44,
            justifyContent: 'center',
            paddingHorizontal: spacing.lg,
            borderRadius: radii.pill,
            borderWidth: 1.5,
            borderColor: c.borderStrong,
        },
        repeatChipSelected: { backgroundColor: c.inverseSurface, borderColor: c.inverseSurface },
        repeatChipText: { ...textStyles.labelSmall, color: c.textPrimary },
        repeatChipTextSelected: { color: c.onInverseSurface },
        blocksRow: { flexDirection: 'row', gap: 10 },
        bigBlock: { flex: 1, height: 92, borderRadius: radii.card, paddingHorizontal: 18, justifyContent: 'center', gap: 2 },
        blockError: { borderWidth: 2, borderColor: c.dangerText },
        dayBlock: { backgroundColor: c.action },
        timeBlock: { backgroundColor: c.surfaceMuted },
        dayCaption: { ...textStyles.labelXSmall, fontFamily: fonts.bold, color: c.onAction },
        dayNumber: { fontFamily: fonts.display, fontSize: 38, lineHeight: 40, color: c.onAction },
        timeCaption: { ...textStyles.labelXSmall, fontFamily: fonts.bold, color: c.textPrimary },
        timeValue: { fontFamily: fonts.displayCompact, fontSize: 30, lineHeight: 34, color: c.textPrimary },
        endLine: { minHeight: 44, justifyContent: 'center' },
        modeRow: { flexDirection: 'row', gap: spacing.sm },
        modeChip: {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            minHeight: 44,
            paddingHorizontal: spacing.sm,
            borderRadius: radii.pill,
            backgroundColor: c.surfaceMuted,
        },
        modeChipSelected: { backgroundColor: c.textPrimary },
        modeChipText: { ...textStyles.labelSmall, color: c.textPrimary },
        modeChipTextSelected: { color: c.textInverse },
        summaryCard: {
            borderRadius: radii.card,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
            padding: spacing.md,
        },
        summaryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
        summaryText: { flex: 1 },
        summaryTitle: { ...textStyles.labelMedium, color: c.textPrimary },
        summarySub: { ...textStyles.paragraphSmall, color: c.textSecondary },
        summaryDivider: { height: 1, backgroundColor: c.border, marginVertical: spacing.sm },
        sheetActions: { gap: spacing.sm, marginTop: spacing.lg },
    });
