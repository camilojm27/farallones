import { useEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { fonts, textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { radii } from "../constants/radii";
import { FLOATING_TAB_BAR, tabBar, tabBarBottomOffset, tabBarFootprint } from "../constants/tabBar";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";
import { Glass } from "./ui/Glass";

/** Room between the capsule's edge and the pill inside it. */
const INSET = 6;
/** The open tab is this much wider than the others, to fit its label. */
const OPEN_EXTRA = 0.8;

const SPRING = { damping: 20, stiffness: 240, mass: 0.7 } as const;

/**
 * Screens inside a tab's stack where the bar stays. Browsing screens keep it,
 * so the user can always jump elsewhere; task screens (forms, admin, the
 * transport board) hide it, because they own the bottom edge with their own
 * actions and the keyboard. The event detail hides it too: its bottom edge
 * belongs to the boleta.
 */
const BAR_SCREENS = new Set([
  "index",
  "events",
  "communities",
  "profile",
  "settings",
  "community/[slug]/index",
  "community/[slug]/members",
]);

type NestedState = { index?: number; routes: { name: string }[] } | undefined;

/** Name of the screen on top of the focused tab's stack, if it has pushed any. */
function topScreen(state: BottomTabBarProps["state"]): string | undefined {
  const nested = (state.routes[state.index] as { state?: NestedState }).state;
  if (!nested) return undefined;
  return nested.routes[nested.index ?? nested.routes.length - 1]?.name;
}

/**
 * Android resizes the window for the keyboard, which would lift the bar on
 * top of it. Hide the bar while the keyboard is up, like the system does.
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
 * Material 3's active indicator: a 64×32 pill behind the icon that widens
 * from its center when the tab opens and shrinks back when it closes.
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

/** One slot of the iOS capsule: it widens as the open-tab pill reaches it. */
function CapsuleSlot({
  index,
  progress,
  unit,
  children,
}: {
  index: number;
  progress: SharedValue<number>;
  unit: number;
  children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const closeness = Math.max(0, 1 - Math.abs(index - progress.value));
    return { width: unit * (1 + OPEN_EXTRA * closeness) };
  });
  return <Animated.View style={style}>{children}</Animated.View>;
}

/**
 * The tab bar, one per platform (guide, section 8).
 *
 * iOS: a floating Liquid Glass capsule. The open tab is a solid pill
 * (Noche, or Alba in the dark) with icon and label that slides and widens on
 * a spring; the other tabs show only their icon. Without Liquid Glass the
 * capsule is solid.
 *
 * Android: an anchored Material 3 bar across the bottom edge, running under
 * the system navigation inset, with a pill indicator behind the open icon
 * and a label under every tab.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const keyboardVisible = useKeyboardVisible();

  const [innerWidth, setInnerWidth] = useState(0);
  const progress = useSharedValue(state.index);
  const placed = useRef(false);
  const count = state.routes.length;
  const unit = innerWidth > 0 ? innerWidth / (count + OPEN_EXTRA) : 0;

  useEffect(() => {
    if (!FLOATING_TAB_BAR || innerWidth === 0) return;
    // The first placement snaps; only later changes travel.
    progress.value = placed.current ? withSpring(state.index, SPRING) : state.index;
    placed.current = true;
  }, [state.index, innerWidth, progress]);

  const pillStyle = useAnimatedStyle(() => ({
    width: unit * (1 + OPEN_EXTRA),
    transform: [{ translateX: unit * progress.value }],
  }));

  const top = topScreen(state);
  const hidden = keyboardVisible || (top !== undefined && !BAR_SCREENS.has(top));
  const offset = tabBarBottomOffset(insets);
  // Slides out of the way rather than vanishing, so a pushed form doesn't
  // make the bottom of the screen jump. No opacity: glass must never sit in
  // a translucent wrapper, so the glass itself switches its effect off.
  const travel = tabBarFootprint(insets) + spacing.lg;
  const hide = useSharedValue(hidden ? 1 : 0);
  useEffect(() => {
    hide.value = withTiming(hidden ? 1 : 0, { duration: 220 });
  }, [hidden, hide]);
  const wrapperStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: hide.value * travel }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    setInnerWidth(e.nativeEvent.layout.width - INSET * 2);
  };

  const tabs = state.routes.map((route, index) => {
    const { options } = descriptors[route.key];
    const focused = index === state.index;
    const label = typeof options.tabBarLabel === "string" ? options.tabBarLabel : (options.title ?? route.name);
    const onPress = () => {
      const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };
    const onLongPress = () => {
      emitter.emit({ type: "tabLongPress", target: route.key });
    };
    const iconColor = focused ? c.onTabActive : c.tabBarInactive;
    const icon = options.tabBarIcon?.({ focused, color: iconColor, size: 24 });
    return { route, options, focused, label, onPress, onLongPress, icon };
  });

  if (!FLOATING_TAB_BAR) {
    return (
      <Animated.View
        style={[styles.anchored, { paddingBottom: insets.bottom }, wrapperStyle]}
        pointerEvents={hidden ? "none" : "box-none"}
      >
        <View style={styles.items} role="tablist">
          {tabs.map(({ route, options, focused, label, onPress, onLongPress, icon }) => (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={onLongPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              testID={options.tabBarButtonTestID}
              android_ripple={{ color: c.brandSubtle, borderless: true, radius: 40 }}
              style={styles.materialItem}
            >
              <MaterialIndicator focused={focused}>{icon}</MaterialIndicator>
              <Text
                style={[styles.materialLabel, focused ? styles.materialLabelActive : styles.materialLabelIdle]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[styles.floatingWrapper, { bottom: offset }, wrapperStyle]}
      pointerEvents={hidden ? "none" : "box-none"}
    >
      <Glass isInteractive visible={!hidden} style={styles.capsule} fallbackStyle={styles.floating} onLayout={onLayout}>
        {unit > 0 && <Animated.View pointerEvents="none" style={[styles.pill, pillStyle]} />}
        <View style={styles.items} role="tablist">
          {tabs.map(({ route, options, focused, label, onPress, onLongPress, icon }, index) => (
            <CapsuleSlot key={route.key} index={index} progress={progress} unit={unit}>
              <Pressable
                onPress={onPress}
                onLongPress={onLongPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                testID={options.tabBarButtonTestID}
                style={({ pressed }) => [styles.capsuleItem, pressed && styles.itemPressed]}
              >
                {icon}
                {focused && (
                  <Text
                    style={styles.capsuleLabel}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    maxFontSizeMultiplier={1.2}
                  >
                    {label}
                  </Text>
                )}
              </Pressable>
            </CapsuleSlot>
          ))}
        </View>
      </Glass>
    </Animated.View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    // iOS -------------------------------------------------------------------
    floatingWrapper: {
      position: "absolute",
      left: 0,
      right: 0,
      alignItems: "center",
      paddingHorizontal: tabBar.sideMargin,
    },
    capsule: {
      width: "100%",
      maxWidth: tabBar.maxWidth,
      height: tabBar.height,
      borderRadius: tabBar.height / 2,
      padding: INSET,
    },
    // The solid capsule floats, so it is one of the few places that earns a shadow.
    floating: {
      shadowColor: c.shadow,
      shadowOpacity: 0.18,
      shadowRadius: 30,
      shadowOffset: { width: 0, height: 10 },
      elevation: 12,
    },
    pill: {
      position: "absolute",
      top: INSET,
      bottom: INSET,
      left: INSET,
      borderRadius: radii.pill,
      backgroundColor: c.tabActiveBackground,
    },
    items: {
      flex: 1,
      flexDirection: "row",
    },
    capsuleItem: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: spacing.sm,
      paddingHorizontal: spacing.sm,
    },
    capsuleLabel: {
      ...textStyles.labelSmall,
      fontFamily: fonts.bold,
      color: c.onTabActive,
      flexShrink: 1,
    },
    itemPressed: {
      transform: [{ scale: 0.92 }],
    },

    // Android ---------------------------------------------------------------
    anchored: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: c.tabBarBackground,
    },
    materialItem: {
      flex: 1,
      height: tabBar.height,
      alignItems: "center",
      paddingTop: spacing.md,
      gap: spacing.xs,
    },
    indicatorSlot: {
      width: 64,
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
      backgroundColor: c.tabActiveBackground,
    },
    materialLabel: {
      ...textStyles.labelXSmall,
    },
    materialLabelActive: {
      fontFamily: fonts.bold,
      color: c.tabBarActive,
    },
    materialLabelIdle: {
      color: c.tabBarInactive,
    },
  });
