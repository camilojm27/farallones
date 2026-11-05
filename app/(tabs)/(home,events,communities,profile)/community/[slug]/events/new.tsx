import React, { useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../../../../../components/ui/Icon';
import { useTranslation } from 'react-i18next';
import FormTextField from '../../../../../../components/FormTextField';
import { useEvent, useSaveEvent, usePublishEvent } from '../../../../../../hooks/useEvent';
import { MediaService } from '../../../../../../services/MediaService';
import { useCommunity } from '../../../../../../hooks/useCommunity';
import type { PreparedImage } from '../../../../../../hooks/useImageUpload';
import i18n from '../../../../../../i18n';
import type {
    EventDetail,
    EventFormPayload,
    EventMode,
    EventRegistrationPolicy,
    EventVisibility,
} from '../../../../../../types';
import { useThemedStyles } from '../../../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../../../theme';
import { ImagePickerField } from '../../../../../../components/ImagePickerField';
import { Button, ListItem, ScreenHeader } from '../../../../../../components/ui';
import { textStyles } from '../../../../../../constants/typography';
import { spacing } from '../../../../../../constants/spacing';
import { radii } from '../../../../../../constants/radii';

// ---------------------------------------------------------------------------
// Option metadata (icons are static; labels resolve via i18n at render time)
// ---------------------------------------------------------------------------

const MODE_META: { value: EventMode; titleKey: string; icon: IconName }[] = [
    { value: 'in_person', titleKey: 'eventForm.modeInPerson', icon: 'walk-outline' },
    { value: 'virtual', titleKey: 'eventForm.modeVirtual', icon: 'videocam-outline' },
    { value: 'hybrid', titleKey: 'eventForm.modeHybrid', icon: 'git-merge-outline' },
];

function getMonths(): string[] {
    return i18n.t('eventForm.months', { returnObjects: true }) as unknown as string[];
}

// ---------------------------------------------------------------------------
// Date helpers (wall-clock, timezone-agnostic to avoid drift on edit)
// ---------------------------------------------------------------------------

function pad2(n: number): string {
    return n < 10 ? `0${n}` : String(n);
}

type DateParts = { year: number; month: number; day: number; hour: number; minute: number };

function parseIso(value: string | null | undefined): DateParts | null {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return {
        year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(),
        hour: date.getHours(), minute: date.getMinutes(),
    };
}

function partsToIso(p: DateParts): string {
    return new Date(p.year, p.month - 1, p.day, p.hour, p.minute).toISOString();
}

function formatParts(value: string): string {
    const p = parseIso(value);
    if (!p) return '';
    return `${pad2(p.day)} ${getMonths()[p.month - 1]} ${p.year} · ${pad2(p.hour)}:${pad2(p.minute)}`;
}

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
    const saveEvent = useSaveEvent(communitySlug);
    const savedSlug = useRef<string | undefined>(editSlug);
    const [preparedCover, setPreparedCover] = useState<PreparedImage | null>(null);
    const [coverUploading, setCoverUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const submitLock = useRef(false);
    const publishEvent = usePublishEvent(communitySlug);

    const visibilityOptions = [
        { value: 'members_only', title: t('eventForm.visMembersTitle'), subtitle: t('eventForm.visMembersSub') },
        { value: 'public_with_community_membership', title: t('eventForm.visPublicMembTitle'), subtitle: t('eventForm.visPublicMembSub') },
        { value: 'public_open', title: t('eventForm.visOpenTitle'), subtitle: t('eventForm.visOpenSub') },
    ];
    const policyOptions = [
        { value: 'auto', title: t('eventForm.policyAutoTitle'), subtitle: t('eventForm.policyAutoSub') },
        { value: 'requires_approval', title: t('eventForm.policyApprovalTitle'), subtitle: t('eventForm.policyApprovalSub') },
    ];

    const [title, setTitle] = useState(event?.title ?? '');
    const [description, setDescription] = useState(event?.description ?? '');
    const [coverKey, setCoverKey] = useState<string | null | undefined>(undefined);
    const [mode, setMode] = useState<EventMode>((event?.mode as EventMode) ?? 'in_person');
    const [locationName, setLocationName] = useState(event?.location?.name ?? '');
    const [locationAddress, setLocationAddress] = useState(event?.location?.address ?? '');
    const [virtualUrl, setVirtualUrl] = useState(event?.virtual_url ?? '');
    const [startsAt, setStartsAt] = useState(event?.starts_at ?? '');
    const [endsAt, setEndsAt] = useState(event?.ends_at ?? '');
    const [visibility, setVisibility] = useState<EventVisibility>((event?.visibility as EventVisibility) ?? 'members_only');
    const [registrationPolicy, setRegistrationPolicy] = useState<EventRegistrationPolicy>(event?.registration_policy ?? 'auto');
    const [autoInvite, setAutoInvite] = useState(!!event?.auto_invite_to_community_on_register);
    const [capacityEnabled, setCapacityEnabled] = useState(event?.capacity != null);
    const [capacity, setCapacity] = useState(event?.capacity != null ? String(event.capacity) : '');
    const [allowPlusOnes, setAllowPlusOnes] = useState(!!event?.allow_plus_ones);
    const [allowWaitlist, setAllowWaitlist] = useState(!!event?.allow_waitlist);
    const [requiresTransport, setRequiresTransport] = useState(!!event?.requires_transport);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const status = event?.status;
    const isDraft = !isEdit || status === 'draft';
    const showLocation = mode === 'in_person' || mode === 'hybrid';
    const showVirtual = mode === 'virtual' || mode === 'hybrid';
    const showAutoInvite = visibility === 'public_open';

    const validate = (): boolean => {
        const next: Record<string, string> = {};
        if (title.trim().length < 2) next.title = t('eventForm.vTitle');
        if (!startsAt) next.starts_at = t('eventForm.vStart');
        if (!endsAt) next.ends_at = t('eventForm.vEnd');
        if (startsAt && endsAt && new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
            next.ends_at = t('eventForm.vEndAfter');
        }
        if (mode === 'virtual' && !virtualUrl.trim()) {
            next.virtual_url = t('eventForm.vVirtual');
        }
        if (capacityEnabled) {
            const n = Number(capacity);
            if (!Number.isInteger(n) || n < 1) next.capacity = t('eventForm.vCapacity');
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const buildPayload = (): EventFormPayload => ({
        title: title.trim(),
        description: description.trim() || null,
        ...(coverKey !== undefined ? { cover_key: coverKey } : {}),
        mode,
        location_name: showLocation ? locationName.trim() || null : null,
        location_address: showLocation ? locationAddress.trim() || null : null,
        virtual_url: showVirtual ? virtualUrl.trim() || null : null,
        starts_at: startsAt,
        ends_at: endsAt,
        timezone: event?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        visibility,
        registration_policy: registrationPolicy,
        auto_invite_to_community_on_register: showAutoInvite ? autoInvite : false,
        capacity: capacityEnabled ? Number(capacity) : null,
        requires_transport: requiresTransport,
        allow_plus_ones: allowPlusOnes,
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

    const save = async (publish: boolean) => {
        if (submitLock.current || coverUploading || !validate()) return;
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
            if (publish) await publishEvent.mutateAsync(saved.slug);
            router.replace(`/event/${saved.slug}`);
        } catch (error) {
            reportError(error, t(publish ? 'eventForm.publishError' : 'eventForm.saveError'));
        } finally {
            submitLock.current = false;
            setSubmitting(false);
        }
    };

    const handleSaveDraft = () => save(false);
    const handlePublish = () => save(true);
    const busy = submitting || coverUploading;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <ScreenHeader back title={isEdit ? t('eventForm.editTitle') : t('eventForm.newTitle')} size="compact" />

            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* 1. Básicos */}
                    <SectionCard title={t('eventForm.basics')} icon="information-circle-outline">
                        <FormTextField
                            label={t('eventForm.titleLabel')}
                            value={title}
                            onChangeText={setTitle}
                            placeholder={t('eventForm.titlePlaceholder')}
                            errors={errors.title ? [errors.title] : []}
                        />
                        <FormTextField
                            label={t('eventForm.descriptionLabel')}
                            value={description}
                            onChangeText={setDescription}
                            placeholder={t('eventForm.descriptionPlaceholder')}
                            multiline
                            numberOfLines={4}
                            style={styles.textArea}
                        />
                        <ImagePickerField
                                label={t('eventForm.coverLabel')}
                                purpose="event_cover"
                                event={event?.slug}
                                currentUrl={event?.cover_image_url}
                                onUploadingChange={setCoverUploading}
                                onPreparedChange={!event ? setPreparedCover : undefined}
                                onChange={setCoverKey}
                            />
                    </SectionCard>

                    {/* 2. Cuándo y dónde */}
                    <SectionCard title={t('eventForm.whenWhere')} icon="calendar-outline">
                        <FieldLabel>{t('eventForm.modality')}</FieldLabel>
                        <View style={styles.modeRow}>
                            {MODE_META.map((opt) => {
                                const selected = mode === opt.value;
                                return (
                                    <TouchableOpacity
                                        key={opt.value}
                                        style={[styles.modeChip, selected && styles.modeChipSelected]}
                                        onPress={() => setMode(opt.value)}
                                        activeOpacity={0.85}
                                    >
                                        <Icon
                                            name={opt.icon}
                                            size={18}
                                            color={selected ? c.textInverse : c.textPrimary}
                                        />
                                        <Text style={[styles.modeChipText, selected && styles.modeChipTextSelected]}>
                                            {t(opt.titleKey)}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <DateTimeField
                            label={t('eventForm.startLabel')}
                            value={startsAt}
                            onChange={setStartsAt}
                            error={errors.starts_at}
                        />
                        <DateTimeField
                            label={t('eventForm.endLabel')}
                            value={endsAt}
                            onChange={setEndsAt}
                            error={errors.ends_at}
                        />

                        {showLocation && (
                            <>
                                <FormTextField
                                    label={t('eventForm.placeLabel')}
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
                                errors={errors.virtual_url ? [errors.virtual_url] : []}
                            />
                        )}
                    </SectionCard>

                    {/* 3. Quién puede ver y registrarse */}
                    <SectionCard title={t('eventForm.whoCanSee')} icon="eye-outline">
                        <FieldLabel>{t('eventForm.visibility')}</FieldLabel>
                        <OptionCards
                            options={visibilityOptions}
                            value={visibility}
                            onChange={(v) => setVisibility(v as EventVisibility)}
                        />
                        <FieldLabel>{t('eventForm.registration')}</FieldLabel>
                        <OptionCards
                            options={policyOptions}
                            value={registrationPolicy}
                            onChange={(v) => setRegistrationPolicy(v as EventRegistrationPolicy)}
                        />
                        {showAutoInvite && (
                            <ToggleRow
                                label={t('eventForm.autoInvite')}
                                hint={t('eventForm.autoInviteHint')}
                                value={autoInvite}
                                onChange={setAutoInvite}
                            />
                        )}
                    </SectionCard>

                    {/* 4. Capacidad y acompañantes */}
                    <SectionCard title={t('eventForm.capacityCompanions')} icon="people-outline">
                        <ToggleRow
                            label={t('eventForm.limitCapacity')}
                            value={capacityEnabled}
                            onChange={setCapacityEnabled}
                        />
                        {capacityEnabled && (
                            <FormTextField
                                label={t('eventForm.maxSpots')}
                                value={capacity}
                                onChangeText={setCapacity}
                                keyboardType="number-pad"
                                placeholder="20"
                                errors={errors.capacity ? [errors.capacity] : []}
                            />
                        )}
                        <ToggleRow
                            label={t('eventForm.allowPlusOnes')}
                            value={allowPlusOnes}
                            onChange={setAllowPlusOnes}
                        />
                        <ToggleRow
                            label={t('eventForm.enableWaitlist')}
                            hint={t('eventForm.waitlistHint')}
                            value={allowWaitlist}
                            onChange={setAllowWaitlist}
                        />
                    </SectionCard>

                    {/* 5. Campos extra requeridos */}
                    <SectionCard title={t('eventForm.requiredFields')} icon="list-outline">
                        {isEdit ? (
                            <ListItem
                                leading="options-outline"
                                title={t('eventForm.configureFields')}
                                onPress={() =>
                                    router.push(
                                        `/community/${communitySlug}/events/${editSlug}/field-requirements` as any,
                                    )
                                }
                            />
                        ) : (
                            <Text style={styles.hintText}>{t('eventForm.saveFirstHint')}</Text>
                        )}
                    </SectionCard>

                    {/* 6. Transporte */}
                    <SectionCard title={t('eventForm.transport')} icon="car-outline">
                        <ToggleRow
                            label={t('eventForm.coordinateTransport')}
                            hint={t('eventForm.transportHint')}
                            value={requiresTransport}
                            onChange={setRequiresTransport}
                        />
                    </SectionCard>

                    {/* Actions */}
                    <View style={styles.actions}>
                        {isDraft && (!isEdit || event?.viewer?.can_publish) && (
                            <Button
                                title={t('eventForm.publish')}
                                icon="megaphone-outline"
                                onPress={handlePublish}
                                disabled={busy}
                            />
                        )}
                        <Button
                            title={isEdit ? t('eventForm.saveChanges') : t('eventForm.saveDraft')}
                            variant={isDraft ? 'secondary' : 'primary'}
                            onPress={handleSaveDraft}
                            loading={busy}
                        />
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

function SectionCard({
    title,
    icon,
    children,
}: {
    title: string;
    icon: IconName;
    children: React.ReactNode;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Icon name={icon} size={20} color={c.textPrimary} />
                <Text style={styles.cardTitle} accessibilityRole="header">{title}</Text>
            </View>
            {children}
        </View>
    );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  const styles = useThemedStyles(makeStyles);
    return <Text style={styles.fieldLabel}>{children}</Text>;
}

function OptionCards({
    options,
    value,
    onChange,
}: {
    options: { value: string; title: string; subtitle: string }[];
    value: string;
    onChange: (value: string) => void;
}) {
  const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.optionGroup}>
            {options.map((opt) => {
                const selected = value === opt.value;
                return (
                    <TouchableOpacity
                        key={opt.value}
                        style={[styles.optionCard, selected && styles.optionCardSelected]}
                        onPress={() => onChange(opt.value)}
                        activeOpacity={0.85}
                    >
                        <View style={styles.radioOuter}>
                            {selected && <View style={styles.radioInner} />}
                        </View>
                        <View style={styles.optionTextWrap}>
                            <Text style={styles.optionTitle}>{opt.title}</Text>
                            <Text style={styles.optionSubtitle}>{opt.subtitle}</Text>
                        </View>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

function ToggleRow({
    label,
    hint,
    value,
    onChange,
}: {
    label: string;
    hint?: string;
    value: boolean;
    onChange: (value: boolean) => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.toggleRow}>
            <View style={styles.toggleTextWrap}>
                <Text style={styles.toggleLabel}>{label}</Text>
                {hint ? <Text style={styles.toggleHint}>{hint}</Text> : null}
            </View>
            <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ true: c.brand, false: c.borderStrong }}
                thumbColor={c.surface}
            />
        </View>
    );
}

function DateTimeField({
    label,
    value,
    onChange,
    error,
}: {
    label: string;
    value: string;
    onChange: (iso: string) => void;
    error?: string;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const months = getMonths();
    const [open, setOpen] = useState(false);
    const now = new Date();
    const currentYear = now.getFullYear();
    const firstYear = Math.min(currentYear, parseIso(value)?.year ?? currentYear);
    const years = Array.from({ length: currentYear + 4 - firstYear }, (_, i) => firstYear + i);

    const parsed = parseIso(value);
    const [draft, setDraft] = useState<DateParts>(
        parsed ?? {
            year: currentYear,
            month: now.getMonth() + 1,
            day: now.getDate(),
            hour: 8,
            minute: 0,
        },
    );

    const daysInMonth = new Date(draft.year, draft.month, 0).getDate();
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const minutes = Array.from({ length: 60 }, (_, i) => i);

    const confirm = () => {
        const safeDay = Math.min(draft.day, daysInMonth);
        onChange(partsToIso({ ...draft, day: safeDay }));
        setOpen(false);
    };

    const handleOpen = () => {
        const p = parseIso(value);
        if (p) setDraft(p);
        setOpen(true);
    };

    return (
        <View style={styles.dtWrap}>
            <FieldLabel>{label}</FieldLabel>
            <TouchableOpacity
                accessibilityLabel={label}
                accessibilityRole="button"
                style={[styles.dtField, error && styles.dtFieldError]}
                onPress={handleOpen}
                activeOpacity={0.7}
            >
                <Icon name="calendar-outline" size={18} color={c.textPrimary} />
                <Text style={[styles.dtValue, !value && styles.dtPlaceholder]}>
                    {value ? formatParts(value) : t('eventForm.selectDateTime')}
                </Text>
                <Icon name="chevron-down" size={18} color={c.textPrimary} />
            </TouchableOpacity>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setOpen(false)} />
                <View style={styles.modalSheet}>
                    <Text style={styles.modalTitle}>{label}</Text>
                    <View style={styles.wheelRow}>
                        <Wheel data={days} selected={draft.day} format={pad2} onSelect={(day) => setDraft((d) => ({ ...d, day }))} label={t('eventForm.wheelDay')} />
                        <Wheel data={months.map((_, i) => i + 1)} selected={draft.month} format={(m) => months[m - 1]} onSelect={(month) => setDraft((d) => ({ ...d, month }))} label={t('eventForm.wheelMonth')} />
                        <Wheel data={years} selected={draft.year} format={String} onSelect={(year) => setDraft((d) => ({ ...d, year }))} label={t('eventForm.wheelYear')} />
                        <Wheel data={hours} selected={draft.hour} format={pad2} onSelect={(hour) => setDraft((d) => ({ ...d, hour }))} label={t('eventForm.wheelHour')} />
                        <Wheel data={minutes} selected={draft.minute} format={pad2} onSelect={(minute) => setDraft((d) => ({ ...d, minute }))} label={t('eventForm.wheelMin')} />
                    </View>
                    <Button title={t('eventForm.done')} onPress={confirm} style={styles.modalConfirm} />
                </View>
            </Modal>
        </View>
    );
}

function Wheel({
    data,
    selected,
    onSelect,
    format,
    label,
}: {
    data: number[];
    selected: number;
    onSelect: (value: number) => void;
    format: (value: number) => string;
    label: string;
}) {
  const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.wheel}>
            <Text style={styles.wheelLabel}>{label}</Text>
            <ScrollView showsVerticalScrollIndicator={false} style={styles.wheelScroll} nestedScrollEnabled>
                {data.map((item) => {
                    const isSel = item === selected;
                    return (
                        <TouchableOpacity
                            key={item}
                            accessibilityLabel={`${label}: ${format(item)}`}
                            accessibilityRole="button"
                            style={[styles.wheelItem, isSel && styles.wheelItemSelected]}
                            onPress={() => onSelect(item)}
                        >
                            <Text style={[styles.wheelItemText, isSel && styles.wheelItemTextSelected]}>
                                {format(item)}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    flex: { flex: 1 },
    centered: { flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' },
    content: { paddingHorizontal: spacing.screen, paddingBottom: spacing['4xl'] },
    // Each group of fields is a section on the page, split by a hairline —
    // no boxed cards.
    card: {
        paddingVertical: spacing.xl,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: c.border,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
    cardTitle: { ...textStyles.headingXSmall, color: c.textPrimary },
    textArea: { minHeight: 112, paddingTop: spacing.md, paddingBottom: spacing.md, textAlignVertical: 'top' },
    fieldLabel: { ...textStyles.labelSmall, color: c.textPrimary, marginBottom: spacing.sm },
    modeRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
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
    optionGroup: { gap: spacing.sm, marginBottom: spacing.sm },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radii.md,
        borderWidth: 2,
        borderColor: c.surfaceMuted,
        backgroundColor: c.surfaceMuted,
    },
    optionCardSelected: { borderColor: c.brand, backgroundColor: c.surface },
    radioOuter: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: c.textPrimary,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
    },
    radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.brand },
    optionTextWrap: { flex: 1 },
    optionTitle: { ...textStyles.labelMedium, color: c.textPrimary },
    optionSubtitle: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: 2 },
    toggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
        minHeight: 56,
    },
    toggleTextWrap: { flex: 1 },
    toggleLabel: { ...textStyles.labelMedium, color: c.textPrimary },
    toggleHint: { ...textStyles.paragraphSmall, color: c.textSecondary, marginTop: 2 },
    hintText: { ...textStyles.paragraphSmall, color: c.textSecondary },
    dtWrap: { marginBottom: spacing.lg },
    dtField: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: 48,
        borderWidth: 2,
        borderColor: c.inputBackground,
        borderRadius: radii.sm,
        paddingHorizontal: spacing.md,
        backgroundColor: c.inputBackground,
    },
    dtFieldError: { borderColor: c.dangerText },
    dtValue: { ...textStyles.paragraphMedium, flex: 1, color: c.textPrimary },
    dtPlaceholder: { color: c.inputPlaceholder },
    errorText: { ...textStyles.paragraphXSmall, color: c.dangerText, marginTop: spacing.sm },
    modalOverlay: { flex: 1, backgroundColor: c.scrim },
    modalSheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: c.surface,
        borderTopLeftRadius: radii.lg,
        borderTopRightRadius: radii.lg,
        padding: spacing.xl,
        paddingBottom: spacing['3xl'],
    },
    modalTitle: { ...textStyles.headingXSmall, color: c.textPrimary, marginBottom: spacing.lg },
    wheelRow: { flexDirection: 'row', gap: spacing.xs },
    wheel: { flex: 1, alignItems: 'center' },
    wheelLabel: { ...textStyles.labelXSmall, color: c.textSecondary, marginBottom: spacing.sm },
    wheelScroll: { height: 180, width: '100%' },
    wheelItem: { paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radii.sm },
    wheelItemSelected: { backgroundColor: c.surfaceMuted },
    wheelItemText: { ...textStyles.paragraphMedium, color: c.textSecondary },
    wheelItemTextSelected: { ...textStyles.labelMedium, color: c.textPrimary },
    modalConfirm: { marginTop: spacing.lg },
    actions: { gap: spacing.sm, marginTop: spacing.xl },
});
