import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../ui/Icon';
import { useTheme } from '../../hooks/useTheme';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { radii } from '../../constants/radii';

export type SelectOption = { value: string; title: string; subtitle: string };

/** A group of large selectable cards: the chosen one is outlined in Montaña with a check. */
export function SelectCards({
    options,
    value,
    onChange,
}: {
    options: SelectOption[];
    value: string;
    onChange: (value: string) => void;
}) {
    const { tokens: c } = useTheme();
    const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.group}>
            {options.map((opt) => {
                const selected = value === opt.value;
                return (
                    <Pressable
                        key={opt.value}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        accessibilityLabel={`${opt.title}. ${opt.subtitle}`}
                        style={[styles.card, selected && styles.cardSelected]}
                        onPress={() => onChange(opt.value)}
                    >
                        <View style={styles.text}>
                            <Text style={styles.title}>{opt.title}</Text>
                            <Text style={styles.subtitle}>{opt.subtitle}</Text>
                        </View>
                        {selected ? <Icon name="checkmark-circle" size={24} color={c.brand} /> : null}
                    </Pressable>
                );
            })}
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        group: { gap: spacing.sm },
        card: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.lg,
            borderRadius: radii.card,
            borderWidth: 2,
            borderColor: c.border,
            backgroundColor: c.surface,
        },
        cardSelected: { borderColor: c.brand },
        text: { flex: 1, gap: 2 },
        title: { ...textStyles.labelMedium, color: c.textPrimary },
        subtitle: { ...textStyles.paragraphSmall, color: c.textSecondary },
    });
