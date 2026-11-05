import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { radii } from "../constants/radii";
import { tabBar, tabBarBottomOffset } from "../constants/tabBar";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";

/** Room between the capsule's edge and the selection pill inside it. */
const INSET = 6;

const SPRING = { damping: 20, stiffness: 240, mass: 0.7 } as const;

/**
 * Screens inside a tab's stack where the bar stays. Browsing screens keep it,
 * so the user can always jump elsewhere; task screens (forms, admin, the
 * transport board) hide it, because they own the bottom edge with their own
 * actions and the keyboard.
 */
const BAR_SCREENS = new Set([
  "index",
  "events",
  "communities",
  "profile",
  "settings",
  "community/[slug]/index",
  "community/[slug]/members",
  "event/[slug]/index",
]);

type NestedState = { index?: number; routes: { name: string }[] } | undefined;

/** Name of the screen on top of the focused tab's stack, if it has pushed any. */
function topScreen(state: BottomTabBarProps["state"]): string | undefined {
  const nested = (state.routes[state.index] as { state?: NestedState }).state;
  if (!nested) return undefined;
  return nested.routes[nested.index ?? nested.routes.length - 1]?.name;
}

/**
 * iOS gets Apple's capsule with a pill sliding under the open tab. Android
 * (and web) gets Material 3's bar, where each tab's own indicator grows
 * out from behind its icon.
 */
const MATERIAL = Platform.OS !== "ios";

/**
 * True when the user asked iOS to reduce transparency. Glass then gives way to
 * the solid capsule, as the system's own bars do.
 */
function useReduceTransparency(): boolean {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let alive = true;
    void AccessibilityInfo.isReduceTransparencyEnabled().then((value) => {
      if (alive) setEnabled(value);
    });
    const sub = AccessibilityInfo.addEventListener("reduceTransparencyChanged", setEnabled);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return enabled;
}

/**
 * Android resizes the window for the keyboard, which would lift a floating bar
 * on top of it. Hide the bar while the keyboard is up, like the system does.
 */
function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const show = Keyboard.addListener("keyboardDidShow", () => setVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/**
 * Material 3's active indicator: a pill behind the icon that widens from its
 * center when the tab opens and shrinks back when it closes.
 */
function MaterialIndicator({ focused, children }: { focused: boolean; children: ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: 220 });
  }, [focused, progress]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scaleX: interpolate(progress.value, [0, 1], [0.5, 1]) }],
  }));

  return (
    <View style={styles.indicatorSlot}>
      <Animated.View pointerEvents="none" style={[styles.indicator, indicatorStyle]} />
      {children}
    </View>
  );
}

/**
 * A floating, rounded tab bar. On iOS 26+ the capsule is native Liquid Glass,
 * so the content scrolling beneath it refracts through, and a pill slides
 * under the open tab on a spring. Older iOS and Reduce Transparency fall back
 * to a solid capsule. Android floats a Material 3 bar: solid surface, rounded
 * corners, and an indicator behind the active icon.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { tokens: c, isDark } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const reduceTransparency = useReduceTransparency();
  const keyboardVisible = useKeyboardVisible();

  // Checked on each render rather than at import time so a test or web build
  // never touches the native module.
  const glass =
    Platform.OS === "ios" &&
    !reduceTransparency &&
    isLiquidGlassAvailable() &&
    isGlassEffectAPIAvailable();

  const [itemWidth, setItemWidth] = useState(0);
  const translateX = useSharedValue(0);
  const placed = useRef(false);

  useEffect(() => {
    if (MATERIAL || itemWidth === 0) return;
    const target = state.index * itemWidth;
    // The first placement snaps; only later changes travel.
    translateX.value = placed.current ? withSpring(target, SPRING) : target;
    placed.current = true;
  }, [state.index, itemWidth, translateX]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const top = topScreen(state);
  const hidden = keyboardVisible || (top !== undefined && !BAR_SCREENS.has(top));
  const offset = tabBarBottomOffset(insets);
  // Slides out of the way rather than vanishing, so a pushed form doesn't
  // make the bottom of the screen jump.
  const hide = useSharedValue(hidden ? 1 : 0);
  useEffect(() => {
    hide.value = withTiming(hidden ? 1 : 0, { duration: 220 });
  }, [hidden, hide]);
  const wrapperStyle = useAnimatedStyle(() => ({
    opacity: 1 - hide.value,
    transform: [{ translateY: hide.value * (tabBar.height + offset + spacing.lg) }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    if (MATERIAL) return;
    const width = e.nativeEvent.layout.width - INSET * 2;
    setItemWidth(width / state.routes.length);
  };

  return (
    <Animated.View
      style={[styles.wrapper, { bottom: offset }, wrapperStyle]}
      pointerEvents={hidden ? "none" : "box-none"}
    >
      <View
        style={[styles.bar, MATERIAL ? styles.materialBar : !glass && styles.solidBar]}
        onLayout={onLayout}
      >
        {glass && (
          <GlassView
            style={[StyleSheet.absoluteFill, styles.glass]}
            glassEffectStyle="regular"
            colorScheme={isDark ? "dark" : "light"}
            pointerEvents="none"
          />
        )}

        {!MATERIAL && itemWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pill,
              { width: itemWidth, backgroundColor: glass ? c.brandSubtleStrong : c.brandSubtle },
              pillStyle,
            ]}
          />
        )}

        <View style={styles.items} role="tablist">
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const focused = index === state.index;
            const color = focused ? c.tabBarActive : c.tabBarInactive;
            const label =
              typeof options.tabBarLabel === "string" ? options.tabBarLabel : (options.title ?? route.name);

            const onPress = () => {
              const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            };
            const onLongPress = () => {
              emitter.emit({ type: "tabLongPress", target: route.key });
            };

            const icon = options.tabBarIcon?.({ focused, color, size: 24 });

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                onLongPress={onLongPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                testID={options.tabBarButtonTestID}
                android_ripple={MATERIAL ? { color: c.brandSubtle, borderless: true, radius: 36 } : undefined}
                style={({ pressed }) => [
                  styles.item,
                  MATERIAL && styles.materialItem,
                  !MATERIAL && pressed && styles.itemPressed,
                ]}
              >
                {MATERIAL ? <MaterialIndicator focused={focused}>{icon}</MaterialIndicator> : icon}
                <Text
                  style={[
                    styles.label,
                    MATERIAL && styles.materialLabel,
                    { color: MATERIAL && focused ? c.textPrimary : color },
                    MATERIAL && focused && styles.materialLabelActive,
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  maxFontSizeMultiplier={1.3}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    wrapper: {
      position: "absolute",
      left: 0,
      right: 0,
      alignItems: "center",
      paddingHorizontal: tabBar.sideMargin,
    },
    bar: {
      width: "100%",
      maxWidth: tabBar.maxWidth,
      height: tabBar.height,
      borderRadius: radii.pill,
      padding: INSET,
    },
    glass: {
      borderRadius: tabBar.height / 2,
    },
    // The fallback capsule is a floating surface, so it is one of the few
    // places in the system that earns a shadow.
    solidBar: {
      backgroundColor: c.tabBarBackground,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
      shadowColor: c.shadow,
      shadowOpacity: 0.12,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 8 },
      elevation: 12,
    },
    // Material's bar: a rounded slab rather than a capsule, so the labels
    // under the indicators have room to breathe.
    materialBar: {
      borderRadius: radii.lg + spacing.sm,
      paddingHorizontal: spacing.xs,
      paddingVertical: 0,
      backgroundColor: c.tabBarBackground,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
      shadowColor: c.shadow,
      elevation: 10,
    },
    pill: {
      position: "absolute",
      top: INSET,
      bottom: INSET,
      left: INSET,
      borderRadius: radii.pill,
    },
    items: {
      flex: 1,
      flexDirection: "row",
    },
    item: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
    },
    materialItem: {
      gap: spacing.xs,
    },
    itemPressed: {
      transform: [{ scale: 0.92 }],
    },
    indicatorSlot: {
      width: 56,
      height: 32,
      alignItems: "center",
      justifyContent: "center",
    },
    indicator: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      borderRadius: radii.pill,
      backgroundColor: c.brandSubtleStrong,
    },
    label: {
      ...textStyles.labelXSmall,
      fontSize: 10,
      lineHeight: 12,
    },
    materialLabel: {
      fontSize: 11,
      lineHeight: 14,
      fontWeight: "500",
    },
    materialLabelActive: {
      fontWeight: "700",
    },
  });
