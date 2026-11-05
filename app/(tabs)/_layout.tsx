import { Icon, type IconName } from "../../components/ui/Icon";
import { Tabs } from "expo-router/js-tabs";
import { useContext } from "react";
import { View, Text, StyleSheet, type ColorValue } from "react-native";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { FloatingTabBar } from "../../components/FloatingTabBar";
import { textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

/**
 * Outline at rest, filled when open (as Apple's own bars do), so the state
 * never rests on color alone.
 */
const TAB_ICONS = {
  home: ["home-outline", "home"],
  events: ["ticket-outline", "ticket"],
  communities: ["people-outline", "people"],
  profile: ["person-circle-outline", "person-circle"],
  settings: ["settings-outline", "settings"],
} satisfies Record<string, [IconName, IconName]>;

function TabIcon({
  symbol,
  color,
  focused,
}: {
  symbol: keyof typeof TAB_ICONS;
  color: ColorValue;
  focused: boolean;
}) {
  const [rest, active] = TAB_ICONS[symbol];
  return <Icon name={focused ? active : rest} size={24} color={color} weight={focused ? "semibold" : "regular"} />;
}

function OfflineBanner() {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  return (
    <View style={styles.banner}>
      <Icon name="cloud-offline-outline" size={16} color={styles.bannerText.color} />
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
          name="events"
          options={{
            title: t("tabs.events"),
            tabBarIcon: ({ color, focused }) => <TabIcon symbol="events" color={color} focused={focused} />,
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
