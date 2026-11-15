import React, { useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import i18n from '../../i18n';
import { Button } from '../ui';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { radii } from '../../constants/radii';
import type { DayParts, TimeParts } from '../../utils/eventForm';

const WHEEL_ITEM_HEIGHT = 40;

function pad2(n: number): string {
    return n < 10 ? `0${n}` : String(n);
}

function getMonths(): string[] {
    return i18n.t('eventForm.months', { returnObjects: true }) as unknown as string[];
}

type Props =
    | { kind: 'date'; visible: boolean; title: string; value: DayParts | null; onClose: () => void; onConfirm: (value: DayParts) => void }
    | { kind: 'time'; visible: boolean; title: string; value: TimeParts | null; onClose: () => void; onConfirm: (value: TimeParts) => void };

const DEFAULT_TIME: TimeParts = { hour: 8, minute: 0 };

/** The wheel picker the form always had, split into a date half and a time half. */
export function WheelPickerModal(props: Props) {
    const styles = useThemedStyles(makeStyles);
    const { t } = useTranslation();
    const { visible, title, onClose } = props;
    const months = getMonths();
    const now = new Date();
    const today: DayParts = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };

    const [draftDay, setDraftDay] = useState<DayParts>(props.kind === 'date' && props.value ? props.value : today);
    const [draftTime, setDraftTime] = useState<TimeParts>(props.kind === 'time' && props.value ? props.value : DEFAULT_TIME);

    // Re-seed from the current value each time the sheet opens.
    const [wasVisible, setWasVisible] = useState(visible);
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) {
            if (props.kind === 'date') setDraftDay(props.value ?? today);
            else setDraftTime(props.value ?? DEFAULT_TIME);
        }
    }

    const firstYear = Math.min(today.year, draftDay.year);
    const years = Array.from({ length: today.year + 4 - firstYear }, (_, i) => firstYear + i);
    const daysInMonth = new Date(draftDay.year, draftDay.month, 0).getDate();
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const minutes = Array.from({ length: 60 }, (_, i) => i);

    const confirm = () => {
        if (props.kind === 'date') props.onConfirm({ ...draftDay, day: Math.min(draftDay.day, daysInMonth) });
        else props.onConfirm(draftTime);
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose} />
            <View style={styles.modalSheet}>
                <Text style={styles.modalTitle}>{title}</Text>
                <View style={styles.wheelRow}>
                    {props.kind === 'date' ? (
                        <>
                            <Wheel data={days} selected={draftDay.day} format={pad2} onSelect={(day) => setDraftDay((d) => ({ ...d, day }))} label={t('eventForm.wheelDay')} />
                            <Wheel data={months.map((_, i) => i + 1)} selected={draftDay.month} format={(m) => months[m - 1]} onSelect={(month) => setDraftDay((d) => ({ ...d, month }))} label={t('eventForm.wheelMonth')} />
                            <Wheel data={years} selected={draftDay.year} format={String} onSelect={(year) => setDraftDay((d) => ({ ...d, year }))} label={t('eventForm.wheelYear')} />
                        </>
                    ) : (
                        <>
                            <Wheel data={hours} selected={draftTime.hour} format={pad2} onSelect={(hour) => setDraftTime((d) => ({ ...d, hour }))} label={t('eventForm.wheelHour')} />
                            <Wheel data={minutes} selected={draftTime.minute} format={pad2} onSelect={(minute) => setDraftTime((d) => ({ ...d, minute }))} label={t('eventForm.wheelMin')} />
                        </>
                    )}
                </View>
                <Button title={t('eventForm.done')} onPress={confirm} style={styles.modalConfirm} />
            </View>
        </Modal>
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
    const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
    // Open on the chosen value, with one row of context above it.
    const showSelected = () => {
        const index = Math.max(data.indexOf(selected), 0);
        scroll.current?.scrollTo({ y: Math.max(index - 1, 0) * WHEEL_ITEM_HEIGHT, animated: false });
    };
    return (
        <View style={styles.wheel}>
            <Text style={styles.wheelLabel}>{label}</Text>
            <ScrollView
                ref={scroll}
                onLayout={showSelected}
                showsVerticalScrollIndicator={false}
                style={styles.wheelScroll}
                nestedScrollEnabled
            >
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
        modalOverlay: { flex: 1, backgroundColor: c.scrim },
        modalSheet: {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: c.surface,
            borderTopLeftRadius: radii.sheet,
            borderTopRightRadius: radii.sheet,
            padding: spacing.xl,
            paddingBottom: spacing['3xl'],
        },
        modalTitle: { ...textStyles.headingXSmall, color: c.textPrimary, marginBottom: spacing.lg },
        wheelRow: { flexDirection: 'row', gap: spacing.xs },
        wheel: { flex: 1, alignItems: 'center' },
        wheelLabel: { ...textStyles.labelXSmall, color: c.textSecondary, marginBottom: spacing.sm },
        wheelScroll: { height: 180, width: '100%' },
        wheelItem: { height: WHEEL_ITEM_HEIGHT, alignItems: 'center', justifyContent: 'center', borderRadius: radii.field },
        wheelItemSelected: { backgroundColor: c.surfaceMuted },
        wheelItemText: { ...textStyles.paragraphMedium, color: c.textSecondary },
        wheelItemTextSelected: { ...textStyles.labelMedium, color: c.textPrimary },
        modalConfirm: { marginTop: spacing.lg },
    });
