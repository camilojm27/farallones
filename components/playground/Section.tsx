import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { textStyles } from "../../constants/typography";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

const sections = {
  colors: { title: "playground.colors.title", caption: "playground.colors.caption" },
  type: { title: "playground.type.title", caption: "playground.type.caption" },
  buttons: { title: "playground.buttons.title", caption: "playground.buttons.caption" },
  fields: { title: "playground.fields.title", caption: "playground.fields.caption" },
  tags: { title: "playground.tags.title", caption: "playground.tags.caption" },
  avatars: { title: "playground.avatars.title", caption: "playground.avatars.caption" },
  rows: { title: "playground.rows.title", caption: "playground.rows.caption" },
  steps: { title: "playground.steps.title", caption: "playground.steps.caption" },
  notices: { title: "playground.notices.title", caption: "playground.notices.caption" },
  empty: { title: "playground.empty.title", caption: "playground.empty.caption" },
  skeleton: { title: "playground.skeleton.title", caption: "playground.skeleton.caption" },
  sheets: { title: "playground.sheets.title", caption: "playground.sheets.caption" },
  toast: { title: "playground.toast.title", caption: "playground.toast.caption" },
  glass: { title: "playground.glass.title", caption: "playground.glass.caption" },
  mark: { title: "playground.mark.title", caption: "playground.mark.caption" },
  night: { title: "playground.night.title", caption: "playground.night.caption" },
  dates: { title: "playground.dates.title", caption: "playground.dates.caption" },
  stamps: { title: "playground.stamps.title", caption: "playground.stamps.caption" },
  seats: { title: "playground.seats.title", caption: "playground.seats.caption" },
  tickets: { title: "playground.tickets.title", caption: "playground.tickets.caption" },
  covers: { title: "playground.covers.title", caption: "playground.covers.caption" },
} as const;

export function Section({ name, children }: { name: keyof typeof sections; children: ReactNode }) {
  const { t } = useTranslation();
  const s = useThemedStyles(makeStyles);
  return <View style={s.section}>
    <Text accessibilityRole="header" style={s.title}>{t(sections[name].title)}</Text>
    <Text style={s.caption}>{t(sections[name].caption)}</Text>
    {children}
  </View>;
}
export function Caption({ children }: { children: ReactNode }) {
  const s = useThemedStyles(makeStyles);
  return <Text style={s.caption}>{children}</Text>;
}
export const layout = StyleSheet.create({ row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 }, stack: { gap: 12 }, stage: { height: 180, borderRadius: 28, overflow: "hidden" } });
const makeStyles = (c: ThemeTokens) => StyleSheet.create({
  section: { gap: 16, paddingVertical: 24, borderBottomWidth: 1, borderBottomColor: c.border },
  title: { ...textStyles.labelLarge, color: c.textPrimary },
  caption: { ...textStyles.paragraphSmall, color: c.textSecondary },
});
