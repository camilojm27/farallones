import { Platform, Pressable, StyleSheet } from "react-native";
import { Glass, IconButton } from "../ui";
import { Icon, type IconName } from "../ui/Icon";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

/**
 * A control over a cover, with the platform rule of the event poster
 * (guide, section 8): a round glass button on iOS, a bare 48-point icon on
 * Android. Over a photo the Android icon is white; over a generated cover,
 * whose sky is always light, it is Noche.
 */
export function CoverControl({
  icon = "arrow-back",
  label,
  onPress,
  onPhoto,
  top,
}: {
  icon?: IconName;
  label: string;
  onPress: () => void;
  onPhoto: boolean;
  top: number;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);

  if (Platform.OS === "ios") {
    return (
      <Glass isInteractive style={[styles.glass, { top }]}>
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={styles.press}>
          <Icon name={icon} size={20} color={c.textPrimary} />
        </Pressable>
      </Glass>
    );
  }

  return (
    <IconButton
      icon={icon}
      variant="plain"
      size={48}
      color={onPhoto ? c.onImage : c.onAction}
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.material, { top }]}
    />
  );
}

const makeStyles = (_c: ThemeTokens) =>
  StyleSheet.create({
    glass: {
      position: "absolute",
      left: spacing.lg,
      width: 44,
      height: 44,
      borderRadius: 22,
    },
    press: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    material: {
      position: "absolute",
      left: spacing.xs,
    },
  });
