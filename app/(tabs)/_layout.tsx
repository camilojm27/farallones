import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router/js-tabs";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import regular from "expo-symbols/androidWeights/regular";
import semiBold from "expo-symbols/androidWeights/semiBold";
import { useContext } from "react";
import { View, Text, StyleSheet, type ColorValue } from "react-native";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { FloatingTabBar } from "../../components/FloatingTabBar";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

type SFSymbol = Extract<SymbolViewProps["name"], string>;
type AndroidSymbol = NonNullable<Exclude<SymbolViewProps["name"], string>["android"]>;

/**
 * Native symbols for each tab: SF Symbols on iOS (outline at rest, filled when
 * open, as Apple's own bars do) and Material Symbols on Android, where the
 * open tab gets a heavier stroke instead.
 */
const TAB_SYMBOLS = {
  home: { ios: "house", iosActive: "house.fill", android: "home" },
  communities: { ios: "person.2", iosActive: "person.2.fill", android: "group" },
  profile: { ios: "person.crop.circle", iosActive: "person.crop.circle.fill", android: "account_circle" },
  settings: { ios: "gearshape", iosActive: "gearshape.fill", android: "settings" },
} satisfies Record<string, { ios: SFSymbol; iosActive: SFSymbol; android: AndroidSymbol }>;

function TabIcon({
  symbol,
  color,
  focused,
}: {
  symbol: keyof typeof TAB_SYMBOLS;
  color: ColorValue;
  focused: boolean;
}) {
  const s = TAB_SYMBOLS[symbol];
  return (
    <SymbolView
      name={{ ios: focused ? s.iosActive : s.ios, android: s.android, web: s.android }}
      weight={{ ios: focused ? "semibold" : "regular", android: focused ? semiBold : regular }}
      size={24}
      tintColor={color}
    />
  );
}

function OfflineBanner() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  return (
    <View style={styles.banner}>
      <Ionicons name="cloud-offline-outline" size={16} color={styles.bannerText.color} />
      <Text style={styles.bannerText}>{t("tabs.offline")}</Text>
    </View>
  );
}

export default function TabLayout() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const { isOffline } = useContext(AuthContext);

  return (
    <View style={styles.container}>
      {isOffline && <OfflineBanner />}
      <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen
          name="index"
          options={{
            title: t("tabs.home"),
            tabBarIcon: ({ color, focused }) => <TabIcon symbol="home" color={color} focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="communities"
          options={{
            title: t("tabs.communities"),
            tabBarIcon: ({ color, focused }) => (
              <TabIcon symbol="communities" color={color} focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t("tabs.profile"),
            tabBarIcon: ({ color, focused }) => <TabIcon symbol="profile" color={color} focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: t("tabs.settings"),
            tabBarIcon: ({ color, focused }) => <TabIcon symbol="settings" color={color} focused={focused} />,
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
    banner: {
      flexDirection: "row",
      gap: spacing.sm,
      backgroundColor: c.textPrimary,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.lg,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 10,
    },
    bannerText: {
      ...textStyles.labelSmall,
      color: c.textInverse,
    },
  });
