import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import { useContext } from "react";
import { View, Text, StyleSheet, ColorValue } from "react-native";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";

function DrawnTabBackground() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View pointerEvents="none" style={styles.drawnTabBackground}>
      <View style={styles.drawnFill} />
      <View style={styles.mountainRidge}>
        <View style={[styles.mountainPeak, styles.mountainPeakOne]}>
          <View style={styles.mountainPeakHighlight} />
        </View>
        <View style={[styles.mountainPeak, styles.mountainPeakTwo]}>
          <View style={styles.mountainPeakHighlightSmall} />
        </View>
        <View style={[styles.mountainPeak, styles.mountainPeakThree]}>
          <View style={styles.mountainPeakHighlight} />
        </View>
        <View style={[styles.mountainPeak, styles.mountainPeakFour]}>
          <View style={styles.mountainPeakHighlightSmall} />
        </View>
        <View style={[styles.ridgeSketchLine, styles.ridgeSketchLineOne]} />
        <View style={[styles.ridgeSketchLine, styles.ridgeSketchLineTwo]} />
        <View style={[styles.ridgeSketchLine, styles.ridgeSketchLineThree]} />
      </View>
    </View>
  );
}

function TabIcon({
  name,
  color,
  size = 24,
}: {
  name: React.ComponentProps<typeof FontAwesome>["name"];
  color: ColorValue;
  size?: number;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.tabIconContainer}>
      <FontAwesome size={size} name={name} color={color} />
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
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { isOffline } = useContext(AuthContext);

  return (
    <View style={styles.container}>
      {isOffline && <OfflineBanner />}
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: c.tabBarActive,
          tabBarInactiveTintColor: c.tabBarInactive,
          tabBarStyle: styles.tabBar,
          tabBarItemStyle: styles.tabBarItem,
          tabBarIconStyle: styles.tabBarIcon,
          tabBarBackground: () => <DrawnTabBackground />,
          tabBarShowLabel: false,
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t("tabs.home"),
            tabBarIcon: ({ color }) => (
              <TabIcon name="compass" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="communities"
          options={{
            title: t("tabs.communities"),
            tabBarIcon: ({ color }) => (
              <TabIcon name="users" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t("tabs.profile"),
            tabBarIcon: ({ color }) => (
              <TabIcon name="user" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: t("tabs.settings"),
            tabBarIcon: ({ color }) => (
              <TabIcon name="cog" color={color} />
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
  tabBar: {
    position: "absolute",
    bottom: 24,
    left: 24,
    right: 24,
    height: 64,
    backgroundColor: "transparent",
    borderRadius: 32,
    borderTopWidth: 0,
    borderWidth: 0,
    paddingTop: 0,
    paddingBottom: 0,
    overflow: "visible",
    shadowColor: c.textPrimary,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 12,
  },
  tabBarItem: {
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 0,
    paddingBottom: 0,
  },
  tabBarIcon: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 0,
  },
  drawnTabBackground: {
    ...StyleSheet.absoluteFill,
  },
  drawnFill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: c.tabBarBackground,
    borderRadius: 34,
  },
  mountainRidge: {
    position: "absolute",
    top: 0,
    left: 18,
    right: 18,
    height: 34,
  },
  mountainPeak: {
    position: "absolute",
    top: -15,
    width: 38,
    height: 38,
    backgroundColor: c.tabBarBackground,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderColor: c.borderOnBrand,
    borderTopLeftRadius: 8,
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    transform: [{ rotate: "45deg" }],
  },
  mountainPeakOne: {
    left: 8,
    top: -10,
    width: 30,
    height: 30,
    transform: [{ rotate: "41deg" }],
  },
  mountainPeakTwo: {
    left: "29%",
    top: -18,
    width: 46,
    height: 46,
    transform: [{ rotate: "47deg" }],
  },
  mountainPeakThree: {
    right: "24%",
    top: -13,
    width: 36,
    height: 36,
    transform: [{ rotate: "43deg" }],
  },
  mountainPeakFour: {
    right: 12,
    top: -20,
    width: 44,
    height: 44,
    transform: [{ rotate: "49deg" }],
  },
  mountainPeakHighlight: {
    position: "absolute",
    top: 7,
    left: 7,
    width: 13,
    height: 2,
    borderRadius: 999,
    backgroundColor: c.tabBarRidgeHighlight,
    transform: [{ rotate: "-8deg" }],
  },
  mountainPeakHighlightSmall: {
    position: "absolute",
    top: 8,
    left: 8,
    width: 9,
    height: 2,
    borderRadius: 999,
    backgroundColor: c.tabBarRidgeLine,
    transform: [{ rotate: "-10deg" }],
  },
  ridgeSketchLine: {
    position: "absolute",
    height: 2,
    borderRadius: 999,
    backgroundColor: c.tabBarRidgeLine,
  },
  ridgeSketchLineOne: {
    left: 2,
    top: 4,
    width: 52,
    transform: [{ rotate: "-10deg" }],
  },
  ridgeSketchLineTwo: {
    left: "41%",
    top: -2,
    width: 62,
    transform: [{ rotate: "8deg" }],
  },
  ridgeSketchLineThree: {
    right: 6,
    top: 2,
    width: 54,
    transform: [{ rotate: "-7deg" }],
  },
  tabIconContainer: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 23,
  },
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
