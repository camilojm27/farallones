import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { fonts } from "../../constants/typography";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import type { ThemeTokens } from "../../theme";
import { dateBlockParts } from "./logic";

export type DateBlockSize = "row" | "poster" | "detail";
export type DateBlockTone = "action" | "muted" | "onPoster";

const SIZES: Record<DateBlockSize, { width: number; height: number; month: number; day: number }> = {
  row: { width: 52, height: 56, month: 10, day: 22 },
  poster: { width: 60, height: 64, month: 11, day: 27 },
  detail: { width: 68, height: 72, month: 12, day: 30 },
};

function toneColors(c: ThemeTokens, tone: DateBlockTone): { bg: string; ink: string } {
  switch (tone) {
    case "action":
      return { bg: c.action, ink: c.onAction };
    case "onPoster":
      // White paper on a poster, the same in both modes.
      return { bg: c.onNight, ink: c.onAction };
    default:
      return { bg: c.surfaceMuted, ink: c.textPrimary };
  }
}

interface DateBlockProps {
  iso: string;
  size?: DateBlockSize;
  /** Alba for the featured event, Bruma for the rest, white on a poster. */
  tone?: DateBlockTone;
  style?: StyleProp<ViewStyle>;
}

/**
 * The date block (guide, section 6): the month in small capitals over the
 * day in the display face. The only way an event's date appears in a list.
 */
export function DateBlock({ iso, size = "row", tone = "muted", style }: DateBlockProps) {
  const { tokens } = useTheme();
  const { i18n } = useTranslation();
  const parts = dateBlockParts(iso, i18n.language);
  const dims = SIZES[size];
  const { bg, ink } = toneColors(tokens, tone);

  if (!parts) return null;

  return (
    <View
      style={[styles.block, { width: dims.width, height: dims.height, backgroundColor: bg }, style]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={parts.label}
    >
      <Text style={[styles.month, { fontSize: dims.month, lineHeight: dims.month + 3, color: ink }]} maxFontSizeMultiplier={1}>
        {parts.month}
      </Text>
      <Text style={[styles.day, { fontSize: dims.day, lineHeight: dims.day + 2, color: ink }]} maxFontSizeMultiplier={1}>
        {parts.day}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    borderRadius: radii.dateBlock,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  month: {
    fontFamily: fonts.bold,
    letterSpacing: 0.4,
  },
  day: {
    fontFamily: fonts.display,
    letterSpacing: -0.6,
  },
});
