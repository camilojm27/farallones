import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { tabBarFootprint } from "../../constants/tabBar";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface ToastOptions {
  message: string;
  /** One optional follow-up, such as "Compartir" or "Deshacer". */
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastContextValue {
  show: (options: ToastOptions | string) => void;
}

const ToastContext = createContext<ToastContextValue>({ show: () => {} });

const DURATION = 4000;
const DURATION_WITH_ACTION = 6500;

/**
 * The short notice (guide, section 7): tells the result of something the
 * person just did and leaves on its own. Decisions go in a sheet and
 * irreversible ones in a system alert; this never asks anything.
 *
 * iOS floats a rounded block above the tab capsule; Android draws a snackbar.
 * It is solid on both: it has to read over any content.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);
  const [progress] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(0);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    Animated.timing(progress, { toValue: 0, duration: 160, useNativeDriver: true }).start(
      ({ finished }) => finished && setToast(null),
    );
  }, [progress]);

  const show = useCallback(
    (options: ToastOptions | string) => {
      const next = typeof options === "string" ? { message: options } : options;
      if (timer.current) clearTimeout(timer.current);
      nextId.current += 1;
      setToast({ ...next, id: nextId.current });
      AccessibilityInfo.announceForAccessibility(next.message);
      progress.setValue(0);
      Animated.timing(progress, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      timer.current = setTimeout(hide, next.actionLabel ? DURATION_WITH_ACTION : DURATION);
    },
    [hide, progress],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <View
          pointerEvents="box-none"
          style={[styles.frame, { bottom: tabBarFootprint(insets) + spacing.md }]}
        >
          <Animated.View
            style={[
              styles.toast,
              {
                opacity: progress,
                transform: [
                  { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
                ],
              },
            ]}
          >
            <Text style={styles.message}>{toast.message}</Text>
            {!!toast.actionLabel && (
              <Pressable
                accessibilityRole="button"
                hitSlop={spacing.md}
                onPress={() => {
                  toast.onAction?.();
                  hide();
                }}
              >
                <Text style={styles.action}>{toast.actionLabel}</Text>
              </Pressable>
            )}
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

/** `const toast = useToast(); toast.show(t("…"))` after a mutation succeeds. */
export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    frame: {
      position: "absolute",
      left: spacing.lg,
      right: spacing.lg,
      alignItems: "center",
    },
    toast: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.lg,
      maxWidth: 440,
      alignSelf: Platform.OS === "ios" ? "center" : "stretch",
      minHeight: 48,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: Platform.OS === "ios" ? radii.card : radii.dateBlock,
      backgroundColor: c.inverseSurface,
      shadowColor: c.shadow,
      shadowOpacity: 0.24,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 8 },
      elevation: 8,
    },
    message: {
      ...textStyles.labelSmall,
      color: c.onInverseSurface,
      flexShrink: 1,
    },
    action: {
      ...textStyles.labelSmall,
      color: c.onInverseSurface,
      textDecorationLine: "underline",
    },
  });
