import { useEffect, useState, type ReactNode } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { BrandMark, useLightStatusBar } from "../brand";
import { textStyles, DISPLAY_MAX_FONT_SCALE } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

export function AuthNight({ children }: { children: ReactNode }) {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [compact, setCompact] = useState(false);
  useLightStatusBar();
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setCompact(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setCompact(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.scroll}>
      <View style={[styles.night, { paddingTop: insets.top + (compact ? 12 : 32), paddingBottom: compact ? 40 : 60 }]}>
        <View style={styles.lockup}>
          <BrandMark size={compact ? 32 : 48} />
          <Text style={[styles.name, compact && styles.compactName]} maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE} adjustsFontSizeToFit numberOfLines={1}>{t("auth.brand.name")}</Text>
        </View>
        {!compact && <Text style={styles.tagline}>{t("auth.brand.tagline")}</Text>}
      </View>
      <View style={[styles.panel, { paddingBottom: insets.bottom + spacing.xl }]}>{children}</View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
const makeStyles = (c: ThemeTokens) => StyleSheet.create({
  root: { flex: 1, backgroundColor: c.night },
  scroll: { flexGrow: 1 },
  night: { paddingHorizontal: spacing.screen, gap: 20, backgroundColor: c.night },
  lockup: { gap: 16 },
  name: { ...textStyles.headingLarge, color: c.onNight },
  compactName: { ...textStyles.headingSmall },
  tagline: { ...textStyles.paragraphMedium, color: c.onNightMuted },
  panel: { flex: 1, marginTop: -28, paddingTop: 28, paddingHorizontal: spacing.screen, borderTopLeftRadius: radii.sheet, borderTopRightRadius: radii.sheet, backgroundColor: c.background },
});
