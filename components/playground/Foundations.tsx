import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { textStyles, DISPLAY_MAX_FONT_SCALE } from "../../constants/typography";
import { useTheme } from "../../hooks/useTheme";
import { Section, Caption, layout } from "./Section";
import type { ThemeTokens } from "../../theme";

const roles: [keyof ThemeTokens, keyof ThemeTokens][] = [
  ["background", "textPrimary"], ["surface", "textPrimary"], ["surfaceMuted", "textPrimary"],
  ["night", "onNight"], ["nightRaised", "onNightMuted"], ["inverseSurface", "onInverseSurface"],
  ["brand", "onBrand"], ["brandStrong", "onBrand"], ["action", "onAction"], ["spice", "onSpice"],
  ["dangerSubtle", "dangerText"], ["successSubtle", "successText"], ["warningSubtle", "warningText"],
  ["border", "textPrimary"], ["borderStrong", "textPrimary"], ["seatEmpty", "textPrimary"], ["skeleton", "textPrimary"],
];
export function Foundations() {
  const { tokens: c } = useTheme();
  const { t } = useTranslation();
  return <>
    <Section name="colors"><View style={layout.row}>{roles.map(([fill, ink]) => <View key={fill} style={{ width: "47%", gap: 8 }}>
      <View style={{ height: 52, backgroundColor: c[fill], borderRadius: 16, borderWidth: 1, borderColor: c.border }} />
      <Text style={[textStyles.labelSmall, { color: c.textPrimary }]}>{fill}</Text>
      <Text style={[textStyles.paragraphXSmall, { color: c.textSecondary }]}>{ink}</Text>
    </View>)}</View></Section>
    <Section name="type">{Object.entries(textStyles).map(([name, style]) => <View key={name} style={{ gap: 8 }}>
      <Caption>{name}</Caption>
      <Text maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE} style={[style, { color: c.textPrimary }]}>{t("playground.sample")}</Text>
    </View>)}</Section>
  </>;
}
