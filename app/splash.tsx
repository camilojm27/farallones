import { StyleSheet, View } from "react-native";
import { BrandMark, useLightStatusBar } from "../components/brand";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";

export default function SplashScreen() {
  const styles = useThemedStyles(makeStyles);
  useLightStatusBar();
  return <View style={styles.page}><BrandMark size={72} /></View>;
}
const makeStyles = (c: ThemeTokens) => StyleSheet.create({
  page: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.night },
});
