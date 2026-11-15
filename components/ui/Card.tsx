import { View, StyleSheet, Pressable, ViewStyle, StyleProp } from "react-native";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  /** `outlined` draws a hairline on the page; `filled` sits on a flat gray. */
  variant?: "outlined" | "filled";
  style?: StyleProp<ViewStyle>;
}

/**
 * Cards are flat (guide, section 5): corner 20, separated from the page by a
 * 1px border or a Bruma fill, never by a shadow. Elevation is only for what
 * floats.
 */
export function Card({ children, onPress, variant = "outlined", style }: CardProps) {
  const styles = useThemedStyles(makeStyles);
  const base = [styles.card, variant === "filled" ? styles.filled : styles.outlined, style];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [base, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={base}>{children}</View>;
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    card: {
      borderRadius: radii.card,
      padding: spacing.lg,
    },
    outlined: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    filled: {
      backgroundColor: c.surfaceMuted,
    },
    pressed: {
      opacity: 0.85,
    },
  });
