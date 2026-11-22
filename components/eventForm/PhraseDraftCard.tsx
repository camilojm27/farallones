import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Icon, Input, Notice } from '../ui';
import { AiError, getAiConfig, type AiErrorCode, type AiSource } from '../../lib/ai';
import { draftEventFromPhrase, filledFields, MAX_PHRASE_LENGTH, type EventDraft, type EventDraftField } from '../../lib/ai/eventDraft';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { radii } from '../../constants/radii';
import { useTheme } from '../../hooks/useTheme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';

/**
 * FARA-75 — "describe your outing in one sentence". The organizer writes or
 * dictates (the keyboard's microphone) the basics; the phone model reads it,
 * or the cloud when the phone has none, and the form fills in for review.
 * A discreet line says where the sentence was read.
 */

const ERROR_KEYS: Partial<Record<AiErrorCode, string>> = {
    network: 'eventForm.ai.errors.network',
    busy: 'eventForm.ai.errors.busy',
    invalid_format: 'eventForm.ai.errors.invalid_format',
    on_device_unavailable: 'eventForm.ai.errors.network',
};

const FIELD_KEYS: Record<EventDraftField, string> = {
    title: 'eventForm.ai.fields.title',
    difficulty: 'eventForm.ai.fields.difficulty',
    day: 'eventForm.ai.fields.day',
    startTime: 'eventForm.ai.fields.startTime',
    endTime: 'eventForm.ai.fields.endTime',
    meetingPoint: 'eventForm.ai.fields.meetingPoint',
    capacity: 'eventForm.ai.fields.capacity',
    equipment: 'eventForm.ai.fields.equipment',
};

/** "a, b y c". Hermes has no Intl.ListFormat. */
function joinList(items: string[], and: string): string {
    if (items.length <= 1) return items.join('');
    return `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;
}

/** Builds with the AI module (Android, and web with Firebase configured) can read a sentence; iOS waits for FARA-77. */
export const phraseDraftSupported = () => {
    const platform = getAiConfig().platform;
    return platform === 'android' || platform === 'web';
};

export function PhraseDraftCard({ onDraft }: { onDraft: (draft: EventDraft) => void }) {
    const { t } = useTranslation();
    const { tokens: c } = useTheme();
    const styles = useThemedStyles(makeStyles);
    const [phrase, setPhrase] = useState('');
    const [reading, setReading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<{ source: AiSource; filled: EventDraftField[] } | null>(null);

    const read = async () => {
        if (reading || !phrase.trim()) return;
        setReading(true);
        setError(null);
        setResult(null);
        try {
            const { draft, source } = await draftEventFromPhrase(phrase);
            const filled = filledFields(draft);
            if (filled.length === 0) {
                setError(t('eventForm.ai.nothingFound'));
                return;
            }
            onDraft(draft);
            setResult({ source, filled });
        } catch (e) {
            const code = e instanceof AiError ? e.code : 'unknown';
            setError(t(ERROR_KEYS[code] ?? 'eventForm.ai.errors.unknown'));
        } finally {
            setReading(false);
        }
    };

    const filledList = result ? joinList(result.filled.map((field) => t(FIELD_KEYS[field])), t('eventForm.ai.and')) : '';

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Icon name="auto-awesome-outline" size={18} color={c.textPrimary} />
                <Text style={styles.title} accessibilityRole="header">{t('eventForm.ai.title')}</Text>
            </View>
            <Text style={styles.support}>{t('eventForm.ai.hint')}</Text>
            <Input
                accessibilityLabel={t('eventForm.ai.title')}
                value={phrase}
                onChangeText={setPhrase}
                placeholder={t('eventForm.ai.placeholder')}
                multiline
                maxLength={MAX_PHRASE_LENGTH}
                style={styles.input}
            />
            <Button
                title={t('eventForm.ai.fill')}
                variant="inverse"
                onPress={() => void read()}
                loading={reading}
                disabled={!phrase.trim()}
            />
            {error ? <Notice kind="warning" message={error} /> : null}
            {result ? (
                <View accessibilityLiveRegion="polite">
                    <Text style={styles.support}>{t('eventForm.ai.filled', { fields: filledList })}</Text>
                    <View style={styles.sourceRow}>
                        <Icon
                            name={result.source === 'on_device' ? 'phone-portrait-outline' : 'cloud-outline'}
                            size={14}
                            color={c.textSecondary}
                        />
                        <Text style={styles.source}>
                            {t(result.source === 'on_device' ? 'eventForm.ai.sourceOnDevice' : 'eventForm.ai.sourceCloud')}
                        </Text>
                    </View>
                </View>
            ) : null}
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        card: {
            gap: spacing.sm,
            padding: spacing.md,
            borderRadius: radii.card,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: c.surface,
        },
        header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
        title: { ...textStyles.labelMedium, color: c.textPrimary },
        support: { ...textStyles.paragraphSmall, color: c.textSecondary },
        input: { minHeight: 88, textAlignVertical: 'top' },
        sourceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
        source: { ...textStyles.labelXSmall, color: c.textSecondary },
    });
