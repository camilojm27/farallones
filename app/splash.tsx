import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";

/** A full-bleed brand field with the wordmark, Base-style: nothing else. */
const SplashScreen = () => {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.container}>
      <View style={styles.lockup}>
        <Ionicons name="compass" size={40} color={c.highlight} />
        <Text style={styles.title}>Farallones</Text>
      </View>
      <ActivityIndicator size="small" color={c.onBrand} style={styles.spinner} />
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
    lockup: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
    },
    title: {
      ...textStyles.display,
      color: c.onBrand,
    },
    spinner: {
      position: "absolute",
      bottom: spacing["4xl"],
    },
  });

export default SplashScreen;
