import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { BrandMark, DateBlock, NightHeader, RidgeCover, SeatTicks, Stamp, TicketBar, TicketCard } from "../brand";
import { Button } from "../ui";
import { textStyles } from "../../constants/typography";
import { useTheme } from "../../hooks/useTheme";
import { Section, Caption, layout } from "./Section";

const iso = "2026-11-23T10:30:00Z";
export function Brand() {
  const { t } = useTranslation();
  const dateUse = t("playground.dateUse", { returnObjects: true }) as Record<string, string>;
  const dateSize = t("playground.dateSize", { returnObjects: true }) as Record<string, string>;
  const stampUse = t("playground.stampUse", { returnObjects: true }) as Record<string, string>;

  const { tokens: c } = useTheme();
  const text = { ...textStyles.paragraphMedium, color: c.textPrimary };
  return <>
    <Section name="mark"><BrandMark /></Section>
    <Section name="night"><NightHeader title={t("playground.day")} subtitle={t("playground.sample")} lightStatusBar={false} /></Section>
    <Section name="dates">{(["action", "muted", "onPoster"] as const).map(tone => <View key={tone} style={layout.stack}><Caption>{dateUse[tone]}</Caption><View style={[layout.row, tone === "onPoster" && { backgroundColor: c.night, padding: 12, borderRadius: 20 }]}>{(["row", "poster", "detail"] as const).map(size => <View key={size} style={layout.stack}><DateBlock iso={iso} tone={tone} size={size} /><Text style={tone === "onPoster" ? { ...textStyles.labelSmall, color: c.onNight } : text}>{dateSize[size]}</Text></View>)}</View></View>)}</Section>
    <Section name="stamps">{(["going", "waitlist", "pending"] as const).map(kind => <View key={kind} style={layout.stack}><Caption>{stampUse[kind]}</Caption><RidgeCover seed={1} style={layout.stage}><Stamp kind={kind} detail={kind === "waitlist" ? t("playground.place") : undefined} size="poster" style={styles.stamp} /></RidgeCover></View>)}</Section>
    <Section name="seats"><Text style={text}>{t("playground.seatCount", { taken: 16, capacity: 20 })}</Text><SeatTicks taken={16} capacity={20} /><Text style={text}>{t("playground.seatCount", { taken: 63, capacity: 100 })}</Text><SeatTicks taken={63} capacity={100} /><Text style={text}>{t("playground.unlimited")}</Text><SeatTicks taken={24} capacity={null} /></Section>
    <Section name="tickets"><View style={[layout.stage, { backgroundColor: c.surfaceMuted }]}><TicketBar title={t("playground.spots")} aboveTabBar={false} style={{ bottom: 16 }}><Button title={t("playground.attend")} size="small" style={{ minHeight: 48 }} onPress={() => {}} /></TicketBar></View><View style={{ backgroundColor: c.night, padding: 16, borderRadius: 20 }}><TicketCard top={<Text style={text}>{t("playground.ticketSeat")}</Text>} bottom={<Text style={text}>{t("playground.sample")}</Text>} /></View></Section>
    <Section name="covers">{[0, 1, 2].map(seed => <RidgeCover key={seed} seed={seed} style={layout.stage} />)}</Section>
  </>;
}
const styles = StyleSheet.create({ stamp: { position: "absolute", right: 24, top: 36 } });
