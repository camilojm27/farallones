import { Stack, useRouter } from "expo-router";
import * as Linking from "expo-linking";
import { AuthContext, User } from "../context/AuthContext";
import React, { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { loadUser, logout, ServiceUnavailableError } from "../services/AuthService";
import { getToken } from "../services/TokenService";
import { setTokenExpiredCallback } from "../utils/axios";
import SplashScreen from "./splash";
import { StatusBar } from "expo-status-bar";
import { QueryClientProvider } from "@tanstack/react-query";
import { PushNotificationsBridge } from "../components/PushNotificationsBridge";
import { useTrailBackgroundSync } from "../hooks/useTrail";
import { ToastProvider } from "../components/ui/Toast";
import { ThemeProvider as NavigationThemeProvider } from "expo-router/react-navigation";
import { queryClient } from "../lib/queryClient";
import { ThemeProvider } from "../context/ThemeContext";
import { useTheme } from "../hooks/useTheme";
import { buildNavigationTheme } from "../theme";
import i18n, { getStoredLocale, initI18n } from "../i18n";
import { resolveInitialRoute } from "../utils/deepLinks";
import { preloadIconFonts } from "../components/ui/Icon";
import { loadAppFonts } from "../utils/fonts";
import { initSentry, Sentry, setSentryUser } from "../lib/sentry";

initSentry();

function Layout() {
  // Wraps everything, splash included, so the very first paint already uses
  // the stored theme mode.
  return (
    <ThemeProvider>
      <RootNavigator />
    </ThemeProvider>
  );
}

function RootNavigator() {
  const [user, setUser] = useState<User | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [status, setStatus] = useState("loading");
  const hasNavigated = useRef(false);
  // URL that launched the app (Universal Link / App Link / custom scheme), so
  // the first redirect does not throw it away.
  const initialUrl = useRef<string | null>(null);
  const router = useRouter();
  const { tokens, isDark } = useTheme();
  useEffect(() => {
    setSentryUser(user?.id ?? null);
  }, [user]);
  const navigationTheme = React.useMemo(
    () => buildNavigationTheme(tokens, isDark),
    [tokens, isDark],
  );

  useEffect(() => {
    async function bootstrap() {
      // Resolve the UI language (stored override → device → default) and load
      // the fonts before rendering any screen, so the first paint is already
      // localized and set in the app's type.
      await Promise.all([initI18n(), preloadIconFonts(), loadAppFonts()]);
      initialUrl.current = await Linking.getInitialURL();

      // Skip the API call entirely if there's no stored token.
      // This prevents a needless 401 from triggering the interceptor on first launch.
      const token = await getToken();
      if (!token) {
        setStatus("idle");
        return;
      }

      try {
        const loadedUser = await loadUser();
        setUser(loadedUser);
        setIsOffline(false);
        // Honor the user's saved language unless they set an explicit override
        // on this device (the override always wins).
        const override = await getStoredLocale();
        if (!override && loadedUser.locale && i18n.language !== loadedUser.locale) {
          await i18n.changeLanguage(loadedUser.locale);
        }
      } catch (error: any) {
        if (error instanceof ServiceUnavailableError && error.cachedUser) {
          setUser(error.cachedUser);
          setIsOffline(true);
        }
        // 401 / other auth error → user stays null → will redirect to login
      } finally {
        setStatus("idle");
      }
    }
    bootstrap();
  }, []);

  // Register the token-expired callback once, so any mid-session 401
  // (not from /logout) cleanly logs the user out.
  useEffect(() => {
    setTokenExpiredCallback(async () => {
      await logout();
      setUser(null);
      setIsOffline(false);
      router.replace("/login");
    });
  }, [router]);

  // Initial navigation — runs once when bootstrap finishes.
  // Using a ref so re-renders (e.g. from the callback above) don't
  // send the user back to /login if they're already navigating elsewhere.
  useEffect(() => {
    if (status !== "idle" || hasNavigated.current) {
      return;
    }
    hasNavigated.current = true;
    router.replace(resolveInitialRoute(initialUrl.current, user !== null) as any);
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (status === "loading") {
    return <SplashScreen />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <NavigationThemeProvider value={navigationTheme}>
        <AuthContext.Provider value={{ user, setUser, isOffline, setIsOffline }}>
          <ToastProvider>
          <StatusBar style={isDark ? "light" : "dark"} />
          {/* Push lives on the phone; the web build (AI diagnostics in Chrome) has none. */}
          {Platform.OS !== "web" && <PushNotificationsBridge />}
          {user && <TrailSyncBridge />}
          {/*
            The session decides which screens exist. Signed in, the login
            screens are gone from the stack, so Back from Home can never land
            on them; signed out, the app's screens are gone. The shared-link
            and invite routes stay reachable both ways: they send a signed-out
            user through login themselves.
          */}
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={user !== null}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="playground" options={{ headerShown: true, title: "Muestrario", headerBackButtonDisplayMode: "minimal" }} />
              <Stack.Screen name="ai-diagnostics" options={{ headerShown: true, title: i18n.t("aiDiagnostics.title"), headerBackButtonDisplayMode: "minimal" }} />
            </Stack.Protected>
            <Stack.Protected guard={user === null}>
              <Stack.Screen name="login" />
              <Stack.Screen name="register" />
              <Stack.Screen name="forgot-password" />
            </Stack.Protected>
            <Stack.Screen name="invite/[code]" />
            <Stack.Screen name="c/[slug]" />
            <Stack.Screen name="e/[slug]" />
          </Stack>
          </ToastProvider>
        </AuthContext.Provider>
      </NavigationThemeProvider>
    </QueryClientProvider>
  );
}

export default Sentry.wrap(Layout);

/** FARA-73 — deletes expired trail packs and uploads pending roll calls when signal returns. */
function TrailSyncBridge() {
  useTrailBackgroundSync(true);
  return null;
}
