import { Platform, StyleSheet, Switch, Text, View } from "react-native";
import { Icon, type IconName } from "./ui/Icon";
import { useTheme } from "../hooks/useTheme";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";
import { spacing } from "../constants/spacing";
import { textStyles } from "../constants/typography";

/**
 * One preference: an optional leading glyph, the title in labelMedium, a
 * supporting sentence saying what it does, and the native switch with the
 * theme's track colors. Rows are separated by a 1 px line.
 */
export function ToggleRow({
  icon,
  label,
  hint,
  value,
  onChange,
  disabled = false,
}: {
  icon?: IconName;
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      {icon && <Icon name={icon} size={20} color={c.textPrimary} />}
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: c.brand, false: c.seatEmpty }}
        // iOS keeps its white knob; Android's Material knob follows the state.
        thumbColor={Platform.OS === "android" ? (value ? c.onBrand : c.surface) : undefined}
        ios_backgroundColor={c.seatEmpty}
        accessibilityLabel={label}
        accessibilityHint={hint}
      />
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      minHeight: 64,
      paddingVertical: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    rowText: { flex: 1, gap: 2 },
    rowLabel: { ...textStyles.labelMedium, color: c.textPrimary },
    rowHint: { ...textStyles.paragraphSmall, color: c.textSecondary },
  });
