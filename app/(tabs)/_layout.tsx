import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs, useSegments } from "expo-router";
import { useContext } from "react";
import { View, Text, StyleSheet, ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { useTheme } from "../../hooks/useTheme";
import { FLOATING_NAV, floatingNavBottom, type ThemeTokens } from "../../theme";

/** Route segment for each tab, in the order they appear on the bar. */
const TAB_SEGMENTS = ["index", "communities", "profile", "settings"] as const;

/**
 * The ridge is drawn once across the whole bar, so each peak has to be placed
 * over the center of its tab. Sizes and angles stay deliberately uneven — the
 * silhouette should look drawn by hand, not plotted on a grid.
 */
const PEAKS = [
  { size: 20, top: -7, rotate: "41deg" },
  { size: 35, top: -14, rotate: "47deg" },
  { size: 28, top: -10, rotate: "43deg" },
  { size: 26, top: -10, rotate: "49deg" },
];

/**
 * Aventura's tab bar. The mountain ridge is not decoration: the peak standing
 * over the open tab catches the dawn light while the rest stay in shadow, so
 * the ornament is also the indicator.
 */
function RidgeBackground({ activeIndex }: { activeIndex: number }) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View pointerEvents="none" style={styles.ridgeBackground}>
      <View style={styles.ridgeFill} />
      <View style={styles.ridge}>
        <View style={[styles.sketchLine, styles.sketchLineOne]} />
        <View style={[styles.sketchLine, styles.sketchLineTwo]} />
        <View style={[styles.sketchLine, styles.sketchLineThree]} />
        {PEAKS.map((peak, index) => (
          <View
            key={index}
            style={[
              styles.peak,
              index === activeIndex && styles.peakLit,
              {
                width: peak.size,
                height: peak.size,
                top: peak.top,
                left: `${(index + 0.5) * (100 / PEAKS.length)}%`,
                marginLeft: -peak.size / 2,
                transform: [{ rotate: peak.rotate }],
              },
            ]}
          >
            <View
              style={[
                styles.peakLight,
                index === activeIndex && styles.peakLightLit,
              ]}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

/** Sobrio's tab bar: a plain surface that separates itself with one hairline. */
function PanelBackground() {
  const styles = useThemedStyles(makeStyles);
  return <View pointerEvents="none" style={styles.panelBackground} />;
}

function TabIcon({
  name,
  color,
  focused,
}: {
  /** Base Ionicons name; the outline variant is derived from it. */
  name: "compass" | "people" | "person" | "settings";
  color: ColorValue;
  focused: boolean;
}) {
  const { chrome } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const anchored = chrome.nav === "anchored";

  return (
    <View style={anchored ? styles.iconSlotAnchored : styles.iconSlotFloating}>
      {anchored && focused && (
        <View style={[styles.rail, { backgroundColor: color }]} />
      )}
      {/* Filled when open, outlined when not, so the state never rests on
          color alone. */}
      {/* React Navigation's tab-bar color may be `null` (inherit) or a
          processed numeric color; Ionicons only takes a color string or a
          native color, so anything else falls through to its default. */}
      <Ionicons
        size={anchored ? 22 : 25}
        name={focused ? name : (`${name}-outline` as const)}
        color={typeof color === "number" ? undefined : (color ?? undefined)}
      />
    </View>
  );
}

function OfflineBanner() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  return (
    <View style={styles.banner}>
      <Text style={styles.bannerText}>{t("tabs.offline")}</Text>
    </View>
  );
}

export default function TabLayout() {
  const { tokens: c, chrome } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { isOffline } = useContext(AuthContext);
  const segments = useSegments();
  const insets = useSafeAreaInsets();

  const anchored = chrome.nav === "anchored";
  // The ridge spans the whole bar, so it needs to know which tab is open.
  // Falls back to the first tab, which is the one Expo Router lands on.
  const matched = TAB_SEGMENTS.findIndex((segment) =>
    (segments as string[]).includes(segment)
  );
  const activeIndex = matched === -1 ? 0 : matched;

  return (
    <View style={styles.container}>
      {isOffline && <OfflineBanner />}
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: c.tabBarActive,
          tabBarInactiveTintColor: c.tabBarInactive,
          tabBarStyle: anchored
            ? styles.barAnchored
            : [styles.barFloating, { bottom: floatingNavBottom(insets.bottom) }],
          tabBarItemStyle: anchored ? styles.itemAnchored : styles.itemFloating,
          tabBarIconStyle: styles.iconSlot,
          tabBarShowLabel: chrome.navLabels,
          tabBarLabelStyle: styles.label,
          tabBarBackground: chrome.navRidge
            ? () => <RidgeBackground activeIndex={activeIndex} />
            : () => <PanelBackground />,
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t("tabs.home"),
            tabBarIcon: ({ color, focused }) => (
              <TabIcon name="compass" color={color} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="communities"
          options={{
            title: t("tabs.communities"),
            tabBarIcon: ({ color, focused }) => (
              <TabIcon name="people" color={color} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t("tabs.profile"),
            tabBarIcon: ({ color, focused }) => (
              <TabIcon name="person" color={color} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: t("tabs.settings"),
            tabBarIcon: ({ color, focused }) => (
              <TabIcon name="settings" color={color} focused={focused} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },

    // --- Aventura: an island above the content -----------------------------
    barFloating: {
      position: "absolute",
      left: 24,
      right: 24,
      height: FLOATING_NAV.height,
      backgroundColor: "transparent",
      borderRadius: FLOATING_NAV.height / 2,
      borderTopWidth: 0,
      borderWidth: 0,
      paddingTop: 0,
      paddingBottom: 0,
      overflow: "visible",
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.22,
      shadowRadius: 18,
      elevation: 12,
    },
    itemFloating: {
      height: FLOATING_NAV.height,
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 0,
      // Lifts the icons 3px: the ridge adds mass above the pill, so centering
      // inside the pill alone leaves them looking low.
      paddingBottom: 6,
    },

    // --- Sobrio: chrome on the bottom edge ---------------------------------
    // No absolute position, so the navigator adds the home-indicator inset
    // itself and the bar meets the edge of the screen.
    // No explicit height: the navigator sizes the bar and adds the
    // home-indicator inset, which is what makes it read as system chrome.
    barAnchored: {
      backgroundColor: "transparent",
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
      elevation: 0,
      shadowOpacity: 0,
      paddingTop: 4,
    },
    itemAnchored: {
      paddingTop: 0,
    },
    label: {
      fontSize: 11,
      fontWeight: "600",
      letterSpacing: 0.2,
      marginTop: 2,
    },

    // --- Icon slot ---------------------------------------------------------
    iconSlot: {
      alignItems: "center",
      justifyContent: "center",
      marginTop: 0,
    },
    iconSlotFloating: {
      width: 42,
      height: 42,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 21,
    },
    iconSlotAnchored: {
      width: 64,
      height: 26,
      alignItems: "center",
      justifyContent: "flex-end",
    },
    /** Sobrio's active marker: a short rule directly over the open tab. */
    rail: {
      position: "absolute",
      top: 0,
      width: 22,
      height: 2,
      borderRadius: 999,
    },

    /** Sobrio paints the bar itself; the hairline on the bar does the rest. */
    panelBackground: {
      ...StyleSheet.absoluteFill,
      backgroundColor: c.tabBarBackground,
    },

    // --- The drawn ridge ---------------------------------------------------
    ridgeBackground: {
      ...StyleSheet.absoluteFill,
    },
    ridgeFill: {
      ...StyleSheet.absoluteFill,
      backgroundColor: c.tabBarBackground,
      borderRadius: FLOATING_NAV.height / 2 + 2,
    },
    ridge: {
      position: "absolute",
      top: 0,
      left: 6,
      right: 6,
      height: 26,
    },
    peak: {
      position: "absolute",
      backgroundColor: c.tabBarBackground,
      borderTopWidth: 1.5,
      borderLeftWidth: 1.5,
      borderColor: c.borderOnBrand,
      borderTopLeftRadius: 8,
      shadowColor: c.shadow,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.12,
      shadowRadius: 4,
    },
    peakLit: {
      borderTopWidth: 2.5,
      borderLeftWidth: 2.5,
      borderColor: c.tabBarActive,
    },
    peakLight: {
      position: "absolute",
      top: 7,
      left: 7,
      width: 11,
      height: 2,
      borderRadius: 999,
      backgroundColor: c.tabBarRidgeLine,
      transform: [{ rotate: "-8deg" }],
    },
    peakLightLit: {
      width: 15,
      height: 2.5,
      backgroundColor: c.tabBarRidgeHighlight,
    },
    sketchLine: {
      position: "absolute",
      height: 2,
      borderRadius: 999,
      backgroundColor: c.tabBarRidgeLine,
    },
    sketchLineOne: {
      left: 2,
      top: 3,
      width: 40,
      transform: [{ rotate: "-10deg" }],
    },
    sketchLineTwo: {
      left: "41%",
      top: -1,
      width: 47,
      transform: [{ rotate: "8deg" }],
    },
    sketchLineThree: {
      right: 6,
      top: 2,
      width: 41,
      transform: [{ rotate: "-7deg" }],
    },

    // --- Offline banner ----------------------------------------------------
    banner: {
      backgroundColor: c.highlight,
      paddingVertical: 8,
      paddingHorizontal: 16,
      alignItems: "center",
      zIndex: 10,
    },
    bannerText: {
      color: c.onHighlight,
      fontSize: 13,
      fontWeight: "600",
    },
  });
