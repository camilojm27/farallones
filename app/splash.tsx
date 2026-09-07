import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";

const SplashScreen = () => {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons name="compass" size={60} color={c.onBrand} />
      </View>
      <Text style={styles.title}>Farallones</Text>
      <ActivityIndicator size="large" color={c.highlight} style={styles.spinner} />
    </View>
  );
};

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: c.brand,
  },
  iconContainer: {
    marginBottom: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: "bold",
    color: c.onBrand,
    letterSpacing: 2,
    marginBottom: 40,
  },
  spinner: {
    marginTop: 20,
  },
});

export default SplashScreen;