import { View, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";

interface DividerProps {
  /** `thick` is Base's 8px gray band between unrelated sections. */
  variant?: "hairline" | "thick";
  style?: StyleProp<ViewStyle>;
}

export function Divider({ variant = "hairline", style }: DividerProps) {
  const { tokens: c } = useTheme();

  return (
    <View
      style={[
        variant === "thick"
          ? { height: spacing.sm, backgroundColor: c.surfaceMuted }
          : { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
        style,
      ]}
    />
  );
}
