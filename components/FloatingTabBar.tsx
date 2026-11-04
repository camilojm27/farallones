import { useEffect, useRef, useState } from "react";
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
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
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
 * A floating, rounded tab bar. On iOS 26+ the capsule is native Liquid Glass,
 * so the content scrolling beneath it refracts through. Everywhere else
 * (Android, older iOS, Reduce Transparency) it is a solid capsule lifted by a
 * soft shadow. A pill slides under the open tab on a spring.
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
    if (itemWidth === 0) return;
    const target = state.index * itemWidth;
    // The first placement snaps; only later changes travel.
    translateX.value = placed.current ? withSpring(target, SPRING) : target;
    placed.current = true;
  }, [state.index, itemWidth, translateX]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width - INSET * 2;
    setItemWidth(width / state.routes.length);
  };

  if (keyboardVisible) return null;

  return (
    <View
      style={[styles.wrapper, { bottom: tabBarBottomOffset(insets) }]}
      pointerEvents="box-none"
    >
      <View style={[styles.bar, !glass && styles.solidBar]} onLayout={onLayout}>
        {glass && (
          <GlassView
            style={[StyleSheet.absoluteFill, styles.glass]}
            glassEffectStyle="regular"
            colorScheme={isDark ? "dark" : "light"}
            pointerEvents="none"
          />
        )}

        {itemWidth > 0 && (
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

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                onLongPress={onLongPress}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                testID={options.tabBarButtonTestID}
                style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
              >
                {options.tabBarIcon?.({ focused, color, size: 24 })}
                <Text style={[styles.label, { color }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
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
    itemPressed: {
      transform: [{ scale: 0.92 }],
    },
    label: {
      ...textStyles.labelXSmall,
      fontSize: 10,
      lineHeight: 12,
      paddingHorizontal: spacing.xs,
    },
  });
