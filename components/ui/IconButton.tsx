import { Pressable, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { Icon, type IconName } from "./Icon";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";

interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  /** `filled` sits on a Bruma disc (the back button); `plain` is the bare glyph. */
  variant?: "filled" | "plain" | "onImage";
  size?: number;
  /** Overrides the glyph color, for controls printed straight on a poster. */
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A round, icon-only control: back, close, overflow, share. */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = "filled",
  size = 40,
  color: colorOverride,
  disabled = false,
  style,
}: IconButtonProps) {
  const { tokens: c } = useTheme();
  const bg =
    variant === "filled" ? c.surfaceMuted : variant === "onImage" ? c.overlayOnImage : "transparent";
  const color = colorOverride ?? (variant === "onImage" ? c.onImage : c.textPrimary);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, backgroundColor: bg },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.55)} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.35,
  },
});
