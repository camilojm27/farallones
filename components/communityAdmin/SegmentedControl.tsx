import { Pressable, StyleSheet, Text, View } from 'react-native';
import { textStyles } from '../../constants/typography';
import { spacing } from '../../constants/spacing';
import { radii } from '../../constants/radii';
import { useThemedStyles } from '../../hooks/useThemedStyles';
import type { ThemeTokens } from '../../theme';

export interface Segment<K extends string> {
    key: K;
    label: string;
    /** A number shown after the label (pending items). */
    count?: number;
    /** What a screen reader says, as a sentence ("Solicitudes. 3 personas esperan respuesta."). */
    accessibilityLabel?: string;
}

/**
 * The app's segmented control: a Bruma track with the open segment as an
 * `inverseSurface` pill, the same gesture as the tab capsule.
 */
export function SegmentedControl<K extends string>({
    segments,
    value,
    onChange,
}: {
    segments: Segment<K>[];
    value: K;
    onChange: (key: K) => void;
}) {
    const styles = useThemedStyles(makeStyles);
    return (
        <View style={styles.track} accessibilityRole="tablist">
            {segments.map((segment) => {
                const active = segment.key === value;
                return (
                    <Pressable
                        key={segment.key}
                        onPress={() => onChange(segment.key)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={segment.accessibilityLabel ?? segment.label}
                        style={({ pressed }) => [styles.segment, active && styles.active, pressed && !active && styles.pressed]}
                    >
                        <Text style={[styles.label, active && styles.activeLabel]} numberOfLines={1}>
                            {segment.label}
                            {segment.count ? <Text style={[styles.count, active && styles.activeLabel]}>{`  ${segment.count}`}</Text> : null}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const makeStyles = (c: ThemeTokens) =>
    StyleSheet.create({
        track: {
            flexDirection: 'row',
            padding: spacing.xs,
            gap: spacing.xs,
            borderRadius: radii.pill,
            backgroundColor: c.surfaceMuted,
        },
        segment: {
            flex: 1,
            minHeight: 40,
            paddingHorizontal: spacing.sm,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radii.pill,
        },
        active: { backgroundColor: c.inverseSurface },
        pressed: { opacity: 0.7 },
        label: { ...textStyles.labelSmall, color: c.textPrimary },
        activeLabel: { color: c.onInverseSurface },
        count: { ...textStyles.labelSmall, color: c.textSecondary },
    });
