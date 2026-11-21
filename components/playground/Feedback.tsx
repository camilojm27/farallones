import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Button, ConfirmSheet, EmptyState, Glass, IconButton, Notice, Sheet, Skeleton, SkeletonRows, useToast } from "../ui";
import { RidgeCover } from "../brand";
import { useTheme } from "../../hooks/useTheme";
import { Section, Caption, layout } from "./Section";

export function Feedback() {
  const { t } = useTranslation();
  const noticeUse = t("playground.noticeUse", { returnObjects: true }) as Record<string, string>;
  const noticeText = t("playground.noticeText", { returnObjects: true }) as Record<string, string>;

  const { tokens: c } = useTheme();
  const toast = useToast();
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const show = () => toast.show(t("playground.result"));
  return <>
    <Section name="notices">{(["info", "positive", "warning", "negative"] as const).map(kind => <View key={kind} style={layout.stack}><Caption>{noticeUse[kind]}</Caption><Notice kind={kind} message={noticeText[kind]} /></View>)}</Section>
    <Section name="empty"><EmptyState title={t("playground.emptyTitle")} message={t("playground.emptyMessage")} actionLabel={t("playground.action")} onAction={show} /></Section>
    <Section name="skeleton"><Skeleton height={100} /><SkeletonRows count={2} /><SkeletonRows count={1} leading="community" /><SkeletonRows count={1} leading="none" /></Section>
    <Section name="sheets"><Button title={t("playground.openSheet")} variant="secondary" onPress={() => setSheet(true)} /><Button title={t("playground.openConfirm")} variant="inverse" onPress={() => setConfirm(true)} /></Section>
    <Section name="toast"><Button title={t("playground.showToast")} variant="secondary" onPress={show} /><Button title={t("playground.showActionToast")} variant="secondary" onPress={() => toast.show({ message: t("playground.result"), actionLabel: t("playground.undo"), onAction: () => toast.show(t("playground.undone")) })} /></Section>
    <Section name="glass"><RidgeCover seed={1} style={layout.stage}><View style={styles.floating}>
      <Glass isInteractive style={styles.control}><IconButton icon="share-outline" size={48} variant="plain" accessibilityLabel={t("playground.share")} onPress={show} /></Glass>
      <View style={[styles.control, { backgroundColor: c.surface, borderColor: c.border, borderWidth: 1 }]}><IconButton icon="share-outline" size={48} variant="plain" accessibilityLabel={t("playground.share")} onPress={show} /></View>
    </View></RidgeCover></Section>
    <Sheet visible={sheet} onClose={() => setSheet(false)} title={t("playground.openSheet")}><Notice message={t("playground.sheetMessage")} /><Button title={t("common.close")} variant="inverse" onPress={() => setSheet(false)} /></Sheet>
    <ConfirmSheet visible={confirm} onClose={() => setConfirm(false)} title={t("playground.openConfirm")} message={t("playground.sheetMessage")} confirmLabel={t("playground.confirm")} confirmVariant="inverse" onConfirm={() => { setConfirm(false); show(); }} />
  </>;
}
const styles = StyleSheet.create({ floating: { position: "absolute", top: 16, left: 16, right: 16, flexDirection: "row", justifyContent: "space-between" }, control: { width: 48, height: 48, borderRadius: 24, overflow: "hidden", justifyContent: "center", alignItems: "center" } });
