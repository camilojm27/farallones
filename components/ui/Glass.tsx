import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";
import { GlassContainer, GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { useTheme } from "../../hooks/useTheme";

/**
 * The only module that imports `expo-glass-effect` (guide, section 8).
 *
 * Glass belongs to the floating navigation layer on iOS: the tab capsule,
 * round buttons over a poster, floating toolbars and search. Never on the
 * ticket bar, stamps, date blocks, Alba buttons, or anything that scrolls
 * with the content, and never glass on glass.
 */

/**
 * True when the user asked iOS to reduce transparency. Glass then gives way
 * to the solid version, as the system's own bars do.
 */
export function useReduceTransparency(): boolean {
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
 * Whether real Liquid Glass can be drawn right now. Checked on each render
 * rather than at import time so a test or a web build never touches the
 * native module. Android and web always get the solid version.
 */
export function useGlassEnabled(): boolean {
  const reduceTransparency = useReduceTransparency();
  return (
    Platform.OS === "ios" &&
    !reduceTransparency &&
    isLiquidGlassAvailable() &&
    isGlassEffectAPIAvailable()
  );
}

interface GlassProps extends ViewProps {
  /** Set on every piece of glass that is touched. */
  isInteractive?: boolean;
  /**
   * Shows or hides the glass effect. Glass never fades with `opacity`: it
   * switches its effect style between `regular` and `none`, animated. The
   * solid version ignores it; hide that one by moving it.
   */
  visible?: boolean;
  /**
   * Extra style for the solid version only, such as the shadow a floating
   * capsule earns when it is not glass.
   */
  fallbackStyle?: StyleProp<ViewStyle>;
}

/**
 * A piece of floating glass. Without Liquid Glass (Android, web, older iOS,
 * Reduce Transparency) it draws a solid `surface` with a hairline border in
 * the same shape. Never give it, or any view that wraps it, an opacity
 * below 1.
 */
export function Glass({
  isInteractive = false,
  visible = true,
  fallbackStyle,
  style,
  children,
  ...rest
}: GlassProps) {
  const { tokens: c, resolvedMode } = useTheme();
  const glass = useGlassEnabled();

  if (glass) {
    return (
      <GlassView
        {...rest}
        style={style}
        glassEffectStyle={{ style: visible ? "regular" : "none", animate: true }}
        colorScheme={resolvedMode}
        isInteractive={isInteractive}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View
      {...rest}
      style={[
        { backgroundColor: c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border },
        style,
        fallbackStyle,
      ]}
    >
      {children}
    </View>
  );
}

interface GlassGroupProps extends ViewProps {
  /** Distance at which neighboring glass shapes start to merge. */
  spacing?: number;
}

/**
 * Wraps neighboring glass buttons so they melt into each other as they come
 * close. A plain view when glass is not available.
 */
export function GlassGroup({ spacing, children, ...rest }: GlassGroupProps) {
  const glass = useGlassEnabled();

  if (glass) {
    return (
      <GlassContainer {...rest} spacing={spacing}>
        {children}
      </GlassContainer>
    );
  }

  return <View {...rest}>{children}</View>;
}
