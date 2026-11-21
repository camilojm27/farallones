import { useCallback, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { DISPLAY_MAX_FONT_SCALE, textStyles } from "../../constants/typography";
import { radii } from "../../constants/radii";
import { Icon, type IconName } from "../ui/Icon";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

/**
 * How many focused screens currently start with a Noche header. Tab stacks
 * keep their screens mounted, so the status bar follows focus rather than
 * mounting: light while any focused screen has Noche at the top, the app's
 * own style otherwise. Counting makes the order of blur and focus between
 * two such screens irrelevant.
 */
let nightScreens = 0;

/**
 * Light status bar content while the screen is focused. The root layout's
 * `<StatusBar>` keeps the default for every other screen.
 */
export function useLightStatusBar(enabled = true) {
  const { isDark } = useTheme();
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return undefined;
      nightScreens += 1;
      setStatusBarStyle("light", true);
      return () => {
        nightScreens = Math.max(0, nightScreens - 1);
        if (nightScreens === 0) setStatusBarStyle(isDark ? "light" : "dark", true);
      };
    }, [enabled, isDark]),
  );
}

interface NightHeaderProps {
  /** The small line on top ("Hola, Camilo"). Plain sentence case, never an uppercase label. */
  greeting?: string;
  /** One word or a short phrase in the display face: the answer to the tab's question. */
  title: string;
  /** An optional supporting sentence under it. */
  subtitle?: string;
  /** Controls at the top right (the bell, the settings button). */
  right?: ReactNode;
  /** Rendered inside the Noche block, under the text (a search field, the review card). */
  children?: ReactNode;
  /**
   * Extra Noche under the content for the next piece to ride over, which
   * then takes `marginTop: -overlap` (Home's protagonist poster).
   */
  overlap?: number;
  /** Turns the status bar light while focused. Off only where the header is not at the top (the showcase). */
  lightStatusBar?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * The Noche header of the tab roots (guide, section 7): a greeting, one big
 * word and a sentence, on Noche from the top edge. Inner screens use a plain
 * bar instead.
 */
export function NightHeader({
  greeting,
  title,
  subtitle,
  right,
  children,
  overlap = 0,
  lightStatusBar = true,
  style,
}: NightHeaderProps) {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  useLightStatusBar(lightStatusBar);

  return (
    <View style={[styles.block, { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xl + overlap }, style]}>
      {/* Keeps Noche above the header when a scroll view bounces past the top. */}
      <View style={styles.overscroll} pointerEvents="none" />
      {(!!greeting || !!right) && (
        <View style={styles.topRow}>
          <Text style={styles.greeting} numberOfLines={1}>
            {greeting ?? ""}
          </Text>
          {right}
        </View>
      )}
      <View style={styles.text}>
        <Text
          style={styles.title}
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.55}
          maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}
        >
          {title}
        </Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {children}
    </View>
  );
}

/** A round control printed on Noche: a translucent disc with a light glyph. */
export function NightIconButton({
  icon,
  accessibilityLabel,
  onPress,
  children,
}: {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  /** Laid over the disc, such as an unread badge. */
  children?: ReactNode;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
      style={({ pressed }) => [styles.iconButton, pressed && styles.iconButtonPressed]}
    >
      <Icon name={icon} size={22} color={c.onNight} />
      {children}
    </Pressable>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    block: {
      backgroundColor: c.night,
      paddingHorizontal: spacing.screen,
      gap: 18,
    },
    overscroll: {
      position: "absolute",
      left: 0,
      right: 0,
      top: -600,
      height: 600,
      backgroundColor: c.night,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: spacing.md,
      minHeight: 44,
    },
    greeting: {
      ...textStyles.paragraphMedium,
      fontSize: 15,
      color: c.onNightMuted,
      flexShrink: 1,
    },
    text: {
      gap: 6,
    },
    title: {
      ...textStyles.display,
      color: c.onNight,
    },
    subtitle: {
      ...textStyles.paragraphMedium,
      lineHeight: 22,
      color: c.onNightMuted,
    },
    iconButton: {
      width: 48,
      height: 48,
      borderRadius: radii.pill,
      backgroundColor: c.nightOverlay,
      borderWidth: 1,
      borderColor: c.nightOverlayBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    iconButtonPressed: {
      transform: [{ scale: 0.94 }],
    },
  });
