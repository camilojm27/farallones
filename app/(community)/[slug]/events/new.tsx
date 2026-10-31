import React, { useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import FormTextField from '../../../../components/FormTextField';
import { useEvent, useCreateEvent, useUpdateEvent, usePublishEvent } from '../../../../hooks/useEvent';
import i18n from '../../../../i18n';
import type {
    EventDetail,
    EventFormPayload,
    EventMode,
    EventRegistrationPolicy,
    EventVisibility,
} from '../../../../types';
import { useThemedStyles } from '../../../../hooks/useThemedStyles';
import { useTheme } from '../../../../hooks/useTheme';
import type { ThemeTokens } from '../../../../theme';
import { ImagePickerField } from '../../../../components/ImagePickerField';

// ---------------------------------------------------------------------------
// Option metadata (icons are static; labels resolve via i18n at render time)
// ---------------------------------------------------------------------------

const MODE_META: { value: EventMode; titleKey: string; icon: keyof typeof Ionicons.glyphMap }[] = [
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
    const m = /(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(value);
    if (!m) return null;
    return {
        year: Number(m[1]),
        month: Number(m[2]),
        day: Number(m[3]),
        hour: Number(m[4]),
        minute: Number(m[5]),
    };
}

function partsToIso(p: DateParts): string {
    return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}:00`;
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
    const communitySlug = params.slug;
    const editSlug = params.event;
    const isEdit = !!editSlug;
    const eventQuery = useEvent(editSlug);

    if (isEdit && eventQuery.isLoading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={c.brand} />
            </View>
        );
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
    const createEvent = useCreateEvent(communitySlug);
    const updateEvent = useUpdateEvent(editSlug ?? '', communitySlug);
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
    const [coverKey, setCoverKey] = useState<string | null>(null);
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
        if (startsAt && endsAt && endsAt <= startsAt) {
            next.ends_at = t('eventForm.vEndAfter');
        }
        if (mode === 'virtual' && !virtualUrl.trim()) {
            next.virtual_url = t('eventForm.vVirtual');
        }
        if (capacityEnabled) {
            const n = parseInt(capacity, 10);
            if (!n || n < 1) next.capacity = t('eventForm.vCapacity');
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const buildPayload = (): EventFormPayload => ({
        title: title.trim(),
        description: description.trim() || null,
        ...(coverKey !== null ? { cover_key: coverKey } : {}),
        mode,
        location_name: showLocation ? locationName.trim() || null : null,
        location_address: showLocation ? locationAddress.trim() || null : null,
        virtual_url: showVirtual ? virtualUrl.trim() || null : null,
        starts_at: startsAt,
        ends_at: endsAt,
        timezone: 'America/Bogota',
        visibility,
        registration_policy: registrationPolicy,
        auto_invite_to_community_on_register: showAutoInvite ? autoInvite : false,
        capacity: capacityEnabled ? parseInt(capacity, 10) : null,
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

    const handleSaveDraft = async () => {
        if (!validate()) return;
        try {
            if (isEdit) {
                await updateEvent.mutateAsync(buildPayload());
                Alert.alert(t('eventForm.savedTitle'), t('eventForm.savedMessage'));
            } else {
                await createEvent.mutateAsync(buildPayload());
                Alert.alert(t('eventForm.draftSavedTitle'), t('eventForm.draftSavedMessage'));
            }
            router.back();
        } catch (error) {
            reportError(error, t('eventForm.saveError'));
        }
    };

    const handlePublish = async () => {
        if (!validate()) return;
        try {
            let slug = editSlug;
            if (isEdit) {
                await updateEvent.mutateAsync(buildPayload());
            } else {
                const created = await createEvent.mutateAsync(buildPayload());
                slug = created.slug;
            }
            if (slug) {
                await publishEvent.mutateAsync(slug);
            }
            Alert.alert(t('eventForm.publishedTitle'), t('eventForm.publishedMessage'));
            router.back();
        } catch (error) {
            reportError(error, t('eventForm.publishError'));
        }
    };

    const busy = createEvent.isPending || updateEvent.isPending || publishEvent.isPending;

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()} accessibilityLabel={t('common.back')}>
                    <Ionicons name="arrow-back" size={22} color={c.brand} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{isEdit ? t('eventForm.editTitle') : t('eventForm.newTitle')}</Text>
                <View style={styles.headerSpacer} />
            </View>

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
                        {event ? (
                            <ImagePickerField
                                label={t('eventForm.coverLabel')}
                                purpose="event_cover"
                                event={event.slug}
                                currentUrl={event.cover_image_url}
                                onChange={setCoverKey}
                            />
                        ) : null}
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
                                        <Ionicons
                                            name={opt.icon}
                                            size={18}
                                            color={selected ? c.brand : c.textSecondary}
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
                            <TouchableOpacity
                                style={styles.linkRow}
                                onPress={() =>
                                    router.push(
                                        `/(community)/${communitySlug}/events/${editSlug}/field-requirements` as any,
                                    )
                                }
                                activeOpacity={0.7}
                            >
                                <Ionicons name="options-outline" size={18} color={c.brand} />
                                <Text style={styles.linkRowText}>{t('eventForm.configureFields')}</Text>
                                <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
                            </TouchableOpacity>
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
                        <TouchableOpacity
                            style={[styles.secondaryButton, busy && styles.disabled]}
                            onPress={handleSaveDraft}
                            disabled={busy}
                            activeOpacity={0.85}
                        >
                            {busy ? (
                                <ActivityIndicator color={c.brand} />
                            ) : (
                                <Text style={styles.secondaryButtonText}>
                                    {isEdit ? t('eventForm.saveChanges') : t('eventForm.saveDraft')}
                                </Text>
                            )}
                        </TouchableOpacity>

                        {isDraft && (
                            <TouchableOpacity
                                style={[styles.primaryButton, busy && styles.disabled]}
                                onPress={handlePublish}
                                disabled={busy}
                                activeOpacity={0.85}
                            >
                                <Ionicons name="megaphone-outline" size={18} color={c.onBrand} />
                                <Text style={styles.primaryButtonText}>{t('eventForm.publish')}</Text>
                            </TouchableOpacity>
                        )}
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
    icon: keyof typeof Ionicons.glyphMap;
    children: React.ReactNode;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Ionicons name={icon} size={18} color={c.brand} />
                <Text style={styles.cardTitle}>{title}</Text>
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
                trackColor={{ true: c.brand, false: c.border }}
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
    const years = Array.from({ length: 4 }, (_, i) => currentYear + i);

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
    const minutes = [0, 15, 30, 45];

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
                style={[styles.dtField, error && styles.dtFieldError]}
                onPress={handleOpen}
                activeOpacity={0.7}
            >
                <Ionicons name="time-outline" size={16} color={c.textSecondary} />
                <Text style={[styles.dtValue, !value && styles.dtPlaceholder]}>
                    {value ? formatParts(value) : t('eventForm.selectDateTime')}
                </Text>
                <Ionicons name="chevron-down" size={16} color={c.textSecondary} />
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
                    <TouchableOpacity style={styles.modalConfirm} onPress={confirm}>
                        <Text style={styles.modalConfirmText}>{t('eventForm.done')}</Text>
                    </TouchableOpacity>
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
    content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 60 },
    card: {
        backgroundColor: c.surface,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: c.border,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: c.textPrimary },
    textArea: { height: 100, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
    fieldLabel: { fontSize: 13, fontWeight: '700', color: c.textPrimary, marginBottom: 8, marginTop: 4 },
    modeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
    modeChip: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.surface,
    },
    modeChipSelected: { borderColor: c.brand, backgroundColor: c.brandSubtle },
    modeChipText: { fontSize: 13, fontWeight: '600', color: c.textSecondary },
    modeChipTextSelected: { color: c.brand },
    optionGroup: { gap: 10, marginBottom: 8 },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: c.border,
    },
    optionCardSelected: { borderColor: c.brand, backgroundColor: c.brandSubtle },
    radioOuter: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: c.brand,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
    },
    radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.brand },
    optionTextWrap: { flex: 1 },
    optionTitle: { fontSize: 15, fontWeight: '700', color: c.textPrimary },
    optionSubtitle: { fontSize: 13, color: c.textSecondary, lineHeight: 18, marginTop: 2 },
    toggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 10,
    },
    toggleTextWrap: { flex: 1 },
    toggleLabel: { fontSize: 15, fontWeight: '600', color: c.textPrimary },
    toggleHint: { fontSize: 12, color: c.textSecondary, lineHeight: 16, marginTop: 2 },
    linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
    linkRowText: { flex: 1, fontSize: 14, fontWeight: '600', color: c.textPrimary },
    hintText: { fontSize: 13, color: c.textSecondary, lineHeight: 19 },
    dtWrap: { marginBottom: 12 },
    dtField: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 14,
        backgroundColor: c.surface,
    },
    dtFieldError: { borderColor: c.danger },
    dtValue: { flex: 1, fontSize: 15, color: c.textPrimary },
    dtPlaceholder: { color: c.textSecondary },
    errorText: { color: c.dangerText, fontSize: 12, fontWeight: '500', marginTop: 4 },
    modalOverlay: { flex: 1, backgroundColor: c.scrim },
    modalSheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: c.surface,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: 20,
        paddingBottom: 36,
    },
    modalTitle: { fontSize: 16, fontWeight: '700', color: c.textPrimary, textAlign: 'center', marginBottom: 14 },
    wheelRow: { flexDirection: 'row', gap: 6 },
    wheel: { flex: 1, alignItems: 'center' },
    wheelLabel: { fontSize: 11, color: c.textSecondary, marginBottom: 6, textTransform: 'uppercase' },
    wheelScroll: { height: 180, width: '100%' },
    wheelItem: { paddingVertical: 9, alignItems: 'center', borderRadius: 8 },
    wheelItemSelected: { backgroundColor: c.brandSubtleStrong },
    wheelItemText: { fontSize: 15, color: c.textSecondary },
    wheelItemTextSelected: { color: c.brand, fontWeight: '700' },
    modalConfirm: {
        marginTop: 18,
        backgroundColor: c.brand,
        paddingVertical: 14,
        borderRadius: 14,
        alignItems: 'center',
    },
    modalConfirmText: { color: c.onBrand, fontSize: 16, fontWeight: '700' },
    actions: { gap: 12, marginTop: 8 },
    secondaryButton: {
        borderWidth: 1.5,
        borderColor: c.brand,
        paddingVertical: 15,
        borderRadius: 16,
        alignItems: 'center',
    },
    secondaryButtonText: { color: c.brand, fontSize: 16, fontWeight: '700' },
    primaryButton: {
        flexDirection: 'row',
        gap: 8,
        backgroundColor: c.highlight,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryButtonText: { color: c.onHighlight, fontSize: 16, fontWeight: 'bold' },
    disabled: { opacity: 0.5 },
});
