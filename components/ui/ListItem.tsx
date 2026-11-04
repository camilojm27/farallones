import { View, Text, Pressable, StyleSheet, StyleProp, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface ListItemProps {
  title: string;
  description?: string;
  /** Ionicons name drawn in a gray disc, or any node (an avatar, an image). */
  leading?: keyof typeof Ionicons.glyphMap | React.ReactNode;
  /** Any node on the right; defaults to a chevron when the row is pressable. */
  trailing?: React.ReactNode;
  onPress?: () => void;
  /** Hairline under the row, inset to the text. */
  divider?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Base's list row — the workhorse of every settings, menu and detail screen:
 * leading artwork, a title with an optional description, and a trailing
 * control or chevron.
 */
export function ListItem({
  title,
  description,
  leading,
  trailing,
  onPress,
  divider = false,
  destructive = false,
  disabled = false,
  style,
}: ListItemProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const titleColor = destructive ? c.dangerText : c.textPrimary;

  const content = (
    <>
      {leading !== undefined && (
        <View style={styles.leading}>
          {typeof leading === "string" ? (
            <View style={[styles.iconDisc, destructive && { backgroundColor: c.dangerSubtle }]}>
              <Ionicons
                name={leading as keyof typeof Ionicons.glyphMap}
                size={20}
                color={titleColor}
              />
            </View>
          ) : (
            leading
          )}
        </View>
      )}
      <View style={[styles.body, divider && styles.bodyDivider]}>
        <View style={styles.text}>
          <Text style={[styles.title, { color: titleColor }]} numberOfLines={2}>
            {title}
          </Text>
          {!!description && (
            <Text style={styles.description} numberOfLines={3}>
              {description}
            </Text>
          )}
        </View>
        {trailing ??
          (onPress ? <Ionicons name="chevron-forward" size={20} color={c.textMuted} /> : null)}
      </View>
    </>
  );

  if (!onPress) {
    return <View style={[styles.row, style]}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: 64,
    },
    pressed: {
      backgroundColor: c.surfaceMuted,
    },
    disabled: {
      opacity: 0.4,
    },
    leading: {
      marginRight: spacing.lg,
    },
    iconDisc: {
      width: 40,
      height: 40,
      borderRadius: radii.pill,
      backgroundColor: c.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    body: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      alignSelf: "stretch",
      paddingVertical: spacing.md,
    },
    bodyDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border,
    },
    text: {
      flex: 1,
      gap: 2,
    },
    title: {
      ...textStyles.labelMedium,
    },
    description: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
    },
  });
