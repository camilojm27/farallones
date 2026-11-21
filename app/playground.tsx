import { ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ScreenHeader } from "../components/ui";
import { SegmentedControl } from "../components/profile/SegmentedControl";
import { Foundations } from "../components/playground/Foundations";
import { Controls } from "../components/playground/Controls";
import { Feedback } from "../components/playground/Feedback";
import { Brand } from "../components/playground/Brand";
import { Caption } from "../components/playground/Section";
import { useTheme } from "../hooks/useTheme";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { spacing } from "../constants/spacing";
import type { ThemeTokens } from "../theme";

/** Offline reference catalogue. The examples deliberately show all visual variants. */
export default function Playground() {
  const { t } = useTranslation();
  const { resolvedMode, setMode } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return <SafeAreaView style={styles.page}>
    <ScreenHeader size="compact" title={t("playground.title")} back={() => router.back()} />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <Caption>{t("playground.intro")}</Caption>
      <SegmentedControl options={[{ key: "light", label: t("playground.light") }, { key: "dark", label: t("playground.dark") }]} value={resolvedMode} onChange={m => void setMode(m)} accessibilityLabel={t("playground.appearance")} />
      <Foundations /><Controls /><Feedback /><Brand />
    </ScrollView>
  </SafeAreaView>;
}
const makeStyles = (c: ThemeTokens) => StyleSheet.create({
  page: { flex: 1, backgroundColor: c.background },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40, gap: 12 },
});
