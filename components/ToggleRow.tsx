import { StyleSheet, Switch, Text, View } from "react-native";
import { Icon, type IconName } from "./ui/Icon";
import { useTheme } from "../hooks/useTheme";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";
import { spacing } from "../constants/spacing";
import { textStyles } from "../constants/typography";

/** An icon, a label with an optional hint, and a switch — one preference. */
export function ToggleRow({
  icon,
  label,
  hint,
  value,
  onChange,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Icon name={icon} size={20} color={c.textPrimary} />
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {hint ? <Text style={styles.rowHint}>{hint}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: c.brand, false: c.borderStrong }}
        thumbColor={c.surface}
        accessibilityLabel={label}
      />
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
    rowText: { flex: 1, gap: 2 },
    rowLabel: { ...textStyles.labelSmall, color: c.textPrimary },
    rowHint: { ...textStyles.paragraphXSmall, color: c.textSecondary },
  });
