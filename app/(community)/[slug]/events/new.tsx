import React, { useEffect, useMemo, useState } from 'react';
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
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../../constants/Colors';
import FormTextField from '../../../../components/FormTextField';
import { useEvent, useCreateEvent, useUpdateEvent, usePublishEvent } from '../../../../hooks/useEvent';
import type {
    EventFormPayload,
    EventMode,
    EventRegistrationPolicy,
    EventVisibility,
} from '../../../../types';

// ---------------------------------------------------------------------------
// Option metadata
// ---------------------------------------------------------------------------

const MODE_OPTIONS: { value: EventMode; title: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { value: 'in_person', title: 'Presencial', icon: 'walk-outline' },
    { value: 'virtual', title: 'Virtual', icon: 'videocam-outline' },
    { value: 'hybrid', title: 'Híbrido', icon: 'git-merge-outline' },
];

const VISIBILITY_OPTIONS: { value: EventVisibility; title: string; subtitle: string }[] = [
    {
        value: 'members_only',
        title: 'Solo miembros',
        subtitle: 'Únicamente miembros activos de la comunidad pueden verlo.',
    },
    {
        value: 'public_with_community_membership',
        title: 'Público (requiere membresía)',
        subtitle: 'Cualquiera lo ve, pero solo miembros pueden inscribirse.',
    },
    {
        value: 'public_open',
        title: 'Abierto al público',
        subtitle: 'Cualquiera lo ve y puede inscribirse, sea miembro o no.',
    },
];

const POLICY_OPTIONS: { value: EventRegistrationPolicy; title: string; subtitle: string }[] = [
    {
        value: 'auto',
        title: 'Automática',
        subtitle: 'La inscripción se confirma al instante.',
    },
    {
        value: 'requires_approval',
        title: 'Requiere aprobación',
        subtitle: 'Un organizador revisa cada solicitud antes de confirmar.',
    },
];

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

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
    return `${pad2(p.day)} ${MONTHS[p.month - 1]} ${p.year} · ${pad2(p.hour)}:${pad2(p.minute)}`;
}

// ===========================================================================
// Screen
// ===========================================================================

export default function EventFormScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ slug: string; event?: string }>();
    const communitySlug = params.slug;
    const editSlug = params.event;
    const isEdit = !!editSlug;

    const eventQuery = useEvent(editSlug);
    const createEvent = useCreateEvent(communitySlug);
    const updateEvent = useUpdateEvent(editSlug ?? '', communitySlug);
    const publishEvent = usePublishEvent(editSlug ?? '', communitySlug);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [coverImageUrl, setCoverImageUrl] = useState('');
    const [mode, setMode] = useState<EventMode>('in_person');
    const [locationName, setLocationName] = useState('');
    const [locationAddress, setLocationAddress] = useState('');
    const [virtualUrl, setVirtualUrl] = useState('');
    const [startsAt, setStartsAt] = useState('');
    const [endsAt, setEndsAt] = useState('');
    const [visibility, setVisibility] = useState<EventVisibility>('members_only');
    const [registrationPolicy, setRegistrationPolicy] = useState<EventRegistrationPolicy>('auto');
    const [autoInvite, setAutoInvite] = useState(false);
    const [capacityEnabled, setCapacityEnabled] = useState(false);
    const [capacity, setCapacity] = useState('');
    const [allowPlusOnes, setAllowPlusOnes] = useState(false);
    const [allowWaitlist, setAllowWaitlist] = useState(false);
    const [requiresTransport, setRequiresTransport] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const event = eventQuery.data;
    const status = event?.status;
    const isDraft = !isEdit || status === 'draft';

    // Prefill when editing.
    useEffect(() => {
        if (!event) return;
        setTitle(event.title ?? '');
        setDescription(event.description ?? '');
        setCoverImageUrl(event.cover_image_url ?? '');
        setMode((event.mode as EventMode) ?? 'in_person');
        setLocationName(event.location?.name ?? '');
        setLocationAddress(event.location?.address ?? '');
        setVirtualUrl(event.virtual_url ?? '');
        setStartsAt(event.starts_at ?? '');
        setEndsAt(event.ends_at ?? '');
        setVisibility((event.visibility as EventVisibility) ?? 'members_only');
        setRegistrationPolicy(event.registration_policy ?? 'auto');
        setAutoInvite(!!event.auto_invite_to_community_on_register);
        setCapacityEnabled(event.capacity != null);
        setCapacity(event.capacity != null ? String(event.capacity) : '');
        setAllowPlusOnes(!!event.allow_plus_ones);
        setAllowWaitlist(!!event.allow_waitlist);
        setRequiresTransport(!!event.requires_transport);
    }, [event]);

    const showLocation = mode === 'in_person' || mode === 'hybrid';
    const showVirtual = mode === 'virtual' || mode === 'hybrid';
    const showAutoInvite = visibility === 'public_open';

    const validate = (): boolean => {
        const next: Record<string, string> = {};
        if (title.trim().length < 2) next.title = 'El título es obligatorio (mín. 2 caracteres).';
        if (!startsAt) next.starts_at = 'Indica cuándo empieza.';
        if (!endsAt) next.ends_at = 'Indica cuándo termina.';
        if (startsAt && endsAt && endsAt <= startsAt) {
            next.ends_at = 'El fin debe ser después del inicio.';
        }
        if (mode === 'virtual' && !virtualUrl.trim()) {
            next.virtual_url = 'Un evento virtual necesita un enlace.';
        }
        if (capacityEnabled) {
            const n = parseInt(capacity, 10);
            if (!n || n < 1) next.capacity = 'Indica una capacidad válida.';
        }
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const buildPayload = (): EventFormPayload => ({
        title: title.trim(),
        description: description.trim() || null,
        cover_image_url: coverImageUrl.trim() || null,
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
            Alert.alert('Revisa los datos', Object.values(validationErrors).flat().join('\n'));
        } else {
            Alert.alert('Error', error?.response?.data?.message || fallback);
        }
    };

    const handleSaveDraft = async () => {
        if (!validate()) return;
        try {
            if (isEdit) {
                await updateEvent.mutateAsync(buildPayload());
                Alert.alert('Listo', 'Evento actualizado.');
            } else {
                await createEvent.mutateAsync(buildPayload());
                Alert.alert('Borrador guardado', 'Tu evento quedó como borrador.');
            }
            router.back();
        } catch (error) {
            reportError(error, 'No se pudo guardar el evento.');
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
                await publishEvent.mutateAsync();
            }
            Alert.alert('Publicado', 'Tu evento ya es visible.');
            router.back();
        } catch (error) {
            reportError(error, 'No se pudo publicar el evento.');
        }
    };

    const busy = createEvent.isPending || updateEvent.isPending || publishEvent.isPending;

    if (isEdit && eventQuery.isLoading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()} accessibilityLabel="Volver">
                    <Ionicons name="arrow-back" size={22} color={COLORS.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{isEdit ? 'Editar evento' : 'Nuevo evento'}</Text>
                <View style={styles.headerSpacer} />
            </View>

            <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* 1. Básicos */}
                    <SectionCard title="Lo básico" icon="information-circle-outline">
                        <FormTextField
                            label="Título *"
                            value={title}
                            onChangeText={setTitle}
                            placeholder="Caminata al Cerro Pico de Loro"
                            errors={errors.title ? [errors.title] : []}
                        />
                        <FormTextField
                            label="Descripción"
                            value={description}
                            onChangeText={setDescription}
                            placeholder="Cuéntale a la gente de qué se trata…"
                            multiline
                            numberOfLines={4}
                            style={styles.textArea}
                        />
                        <FormTextField
                            label="Imagen de portada (URL)"
                            value={coverImageUrl}
                            onChangeText={setCoverImageUrl}
                            placeholder="https://…"
                            keyboardType="url"
                        />
                    </SectionCard>

                    {/* 2. Cuándo y dónde */}
                    <SectionCard title="Cuándo y dónde" icon="calendar-outline">
                        <FieldLabel>Modalidad</FieldLabel>
                        <View style={styles.modeRow}>
                            {MODE_OPTIONS.map((opt) => {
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
                                            color={selected ? COLORS.primary : COLORS.gray}
                                        />
                                        <Text style={[styles.modeChipText, selected && styles.modeChipTextSelected]}>
                                            {opt.title}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <DateTimeField
                            label="Inicio *"
                            value={startsAt}
                            onChange={setStartsAt}
                            error={errors.starts_at}
                        />
                        <DateTimeField
                            label="Fin *"
                            value={endsAt}
                            onChange={setEndsAt}
                            error={errors.ends_at}
                        />

                        {showLocation && (
                            <>
                                <FormTextField
                                    label="Lugar"
                                    value={locationName}
                                    onChangeText={setLocationName}
                                    placeholder="Parque de los Nevados"
                                />
                                <FormTextField
                                    label="Dirección"
                                    value={locationAddress}
                                    onChangeText={setLocationAddress}
                                    placeholder="Punto de encuentro"
                                />
                            </>
                        )}
                        {showVirtual && (
                            <FormTextField
                                label={mode === 'virtual' ? 'Enlace virtual *' : 'Enlace virtual'}
                                value={virtualUrl}
                                onChangeText={setVirtualUrl}
                                placeholder="https://meet…"
                                keyboardType="url"
                                errors={errors.virtual_url ? [errors.virtual_url] : []}
                            />
                        )}
                    </SectionCard>

                    {/* 3. Quién puede ver y registrarse */}
                    <SectionCard title="Quién puede ver y registrarse" icon="eye-outline">
                        <FieldLabel>Visibilidad</FieldLabel>
                        <OptionCards
                            options={VISIBILITY_OPTIONS}
                            value={visibility}
                            onChange={(v) => setVisibility(v as EventVisibility)}
                        />
                        <FieldLabel>Inscripción</FieldLabel>
                        <OptionCards
                            options={POLICY_OPTIONS}
                            value={registrationPolicy}
                            onChange={(v) => setRegistrationPolicy(v as EventRegistrationPolicy)}
                        />
                        {showAutoInvite && (
                            <ToggleRow
                                label="Auto-invitar a la comunidad"
                                hint="Quien se inscriba se une automáticamente a la comunidad."
                                value={autoInvite}
                                onChange={setAutoInvite}
                            />
                        )}
                    </SectionCard>

                    {/* 4. Capacidad y acompañantes */}
                    <SectionCard title="Capacidad y acompañantes" icon="people-outline">
                        <ToggleRow
                            label="Limitar capacidad"
                            value={capacityEnabled}
                            onChange={setCapacityEnabled}
                        />
                        {capacityEnabled && (
                            <FormTextField
                                label="Cupos máximos"
                                value={capacity}
                                onChangeText={setCapacity}
                                keyboardType="number-pad"
                                placeholder="20"
                                errors={errors.capacity ? [errors.capacity] : []}
                            />
                        )}
                        <ToggleRow
                            label="Permitir acompañantes (+1)"
                            value={allowPlusOnes}
                            onChange={setAllowPlusOnes}
                        />
                        <ToggleRow
                            label="Habilitar lista de espera"
                            hint="Cuando se llene, la gente entra a una cola."
                            value={allowWaitlist}
                            onChange={setAllowWaitlist}
                        />
                    </SectionCard>

                    {/* 5. Campos extra requeridos */}
                    <SectionCard title="Campos requeridos" icon="list-outline">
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
                                <Ionicons name="options-outline" size={18} color={COLORS.primary} />
                                <Text style={styles.linkRowText}>Configurar campos que pides al inscribirse</Text>
                                <Ionicons name="chevron-forward" size={18} color={COLORS.gray} />
                            </TouchableOpacity>
                        ) : (
                            <Text style={styles.hintText}>
                                Guarda el evento primero para configurar los campos que pedirás a quienes se inscriban.
                            </Text>
                        )}
                    </SectionCard>

                    {/* 6. Transporte */}
                    <SectionCard title="Transporte" icon="car-outline">
                        <ToggleRow
                            label="Coordinar transporte"
                            hint="Los asistentes con vehículo podrán ofrecer cupos."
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
                                <ActivityIndicator color={COLORS.primary} />
                            ) : (
                                <Text style={styles.secondaryButtonText}>
                                    {isEdit ? 'Guardar cambios' : 'Guardar borrador'}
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
                                <Ionicons name="megaphone-outline" size={18} color={COLORS.white} />
                                <Text style={styles.primaryButtonText}>Publicar</Text>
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
    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Ionicons name={icon} size={18} color={COLORS.primary} />
                <Text style={styles.cardTitle}>{title}</Text>
            </View>
            {children}
        </View>
    );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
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
    return (
        <View style={styles.toggleRow}>
            <View style={styles.toggleTextWrap}>
                <Text style={styles.toggleLabel}>{label}</Text>
                {hint ? <Text style={styles.toggleHint}>{hint}</Text> : null}
            </View>
            <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ true: COLORS.primary, false: COLORS.lightGray }}
                thumbColor={COLORS.white}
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
    const [open, setOpen] = useState(false);
    const now = new Date();
    const currentYear = now.getFullYear();
    const years = useMemo(
        () => Array.from({ length: 4 }, (_, i) => currentYear + i),
        [currentYear],
    );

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

    useEffect(() => {
        const p = parseIso(value);
        if (p) setDraft(p);
    }, [value]);

    const daysInMonth = new Date(draft.year, draft.month, 0).getDate();
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const minutes = [0, 15, 30, 45];

    const confirm = () => {
        const safeDay = Math.min(draft.day, daysInMonth);
        onChange(partsToIso({ ...draft, day: safeDay }));
        setOpen(false);
    };

    return (
        <View style={styles.dtWrap}>
            <FieldLabel>{label}</FieldLabel>
            <TouchableOpacity
                style={[styles.dtField, error && styles.dtFieldError]}
                onPress={() => setOpen(true)}
                activeOpacity={0.7}
            >
                <Ionicons name="time-outline" size={16} color={COLORS.gray} />
                <Text style={[styles.dtValue, !value && styles.dtPlaceholder]}>
                    {value ? formatParts(value) : 'Seleccionar fecha y hora'}
                </Text>
                <Ionicons name="chevron-down" size={16} color={COLORS.gray} />
            </TouchableOpacity>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setOpen(false)} />
                <View style={styles.modalSheet}>
                    <Text style={styles.modalTitle}>{label}</Text>
                    <View style={styles.wheelRow}>
                        <Wheel data={days} selected={draft.day} format={pad2} onSelect={(day) => setDraft((d) => ({ ...d, day }))} label="Día" />
                        <Wheel data={MONTHS.map((_, i) => i + 1)} selected={draft.month} format={(m) => MONTHS[m - 1]} onSelect={(month) => setDraft((d) => ({ ...d, month }))} label="Mes" />
                        <Wheel data={years} selected={draft.year} format={String} onSelect={(year) => setDraft((d) => ({ ...d, year }))} label="Año" />
                        <Wheel data={hours} selected={draft.hour} format={pad2} onSelect={(hour) => setDraft((d) => ({ ...d, hour }))} label="Hora" />
                        <Wheel data={minutes} selected={draft.minute} format={pad2} onSelect={(minute) => setDraft((d) => ({ ...d, minute }))} label="Min" />
                    </View>
                    <TouchableOpacity style={styles.modalConfirm} onPress={confirm}>
                        <Text style={styles.modalConfirmText}>Listo</Text>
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

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    flex: { flex: 1 },
    centered: { flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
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
    content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 60 },
    card: {
        backgroundColor: COLORS.white,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
    textArea: { height: 100, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
    fieldLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 8, marginTop: 4 },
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
        borderColor: COLORS.lightGray,
        backgroundColor: COLORS.white,
    },
    modeChipSelected: { borderColor: COLORS.primary, backgroundColor: 'rgba(107, 76, 154, 0.06)' },
    modeChipText: { fontSize: 13, fontWeight: '600', color: COLORS.gray },
    modeChipTextSelected: { color: COLORS.primary },
    optionGroup: { gap: 10, marginBottom: 8 },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 14,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
    },
    optionCardSelected: { borderColor: COLORS.primary, backgroundColor: 'rgba(107, 76, 154, 0.06)' },
    radioOuter: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
    },
    radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.primary },
    optionTextWrap: { flex: 1 },
    optionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
    optionSubtitle: { fontSize: 13, color: COLORS.gray, lineHeight: 18, marginTop: 2 },
    toggleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 10,
    },
    toggleTextWrap: { flex: 1 },
    toggleLabel: { fontSize: 15, fontWeight: '600', color: COLORS.text },
    toggleHint: { fontSize: 12, color: COLORS.gray, lineHeight: 16, marginTop: 2 },
    linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
    linkRowText: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.text },
    hintText: { fontSize: 13, color: COLORS.gray, lineHeight: 19 },
    dtWrap: { marginBottom: 12 },
    dtField: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        borderWidth: 1,
        borderColor: COLORS.lightGray,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 14,
        backgroundColor: COLORS.white,
    },
    dtFieldError: { borderColor: '#FF6B6B' },
    dtValue: { flex: 1, fontSize: 15, color: COLORS.text },
    dtPlaceholder: { color: COLORS.gray },
    errorText: { color: '#FF6B6B', fontSize: 12, fontWeight: '500', marginTop: 4 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(61, 61, 92, 0.5)' },
    modalSheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: COLORS.white,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: 20,
        paddingBottom: 36,
    },
    modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, textAlign: 'center', marginBottom: 14 },
    wheelRow: { flexDirection: 'row', gap: 6 },
    wheel: { flex: 1, alignItems: 'center' },
    wheelLabel: { fontSize: 11, color: COLORS.gray, marginBottom: 6, textTransform: 'uppercase' },
    wheelScroll: { height: 180, width: '100%' },
    wheelItem: { paddingVertical: 9, alignItems: 'center', borderRadius: 8 },
    wheelItemSelected: { backgroundColor: 'rgba(107, 76, 154, 0.1)' },
    wheelItemText: { fontSize: 15, color: COLORS.gray },
    wheelItemTextSelected: { color: COLORS.primary, fontWeight: '700' },
    modalConfirm: {
        marginTop: 18,
        backgroundColor: COLORS.primary,
        paddingVertical: 14,
        borderRadius: 14,
        alignItems: 'center',
    },
    modalConfirmText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
    actions: { gap: 12, marginTop: 8 },
    secondaryButton: {
        borderWidth: 1.5,
        borderColor: COLORS.primary,
        paddingVertical: 15,
        borderRadius: 16,
        alignItems: 'center',
    },
    secondaryButtonText: { color: COLORS.primary, fontSize: 16, fontWeight: '700' },
    primaryButton: {
        flexDirection: 'row',
        gap: 8,
        backgroundColor: COLORS.secondary,
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryButtonText: { color: COLORS.white, fontSize: 16, fontWeight: 'bold' },
    disabled: { opacity: 0.5 },
});
