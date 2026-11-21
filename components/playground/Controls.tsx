import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { Avatar, Badge, Button, Input, ListItem, Tag } from "../ui";
import FormTextField from "../FormTextField";
import { ToggleRow } from "../ToggleRow";
import { RoleBadge } from "../RoleBadge";
import { VisibilityBadge } from "../VisibilityBadge";
import { SegmentedControl } from "../profile/SegmentedControl";
import { SelectCards } from "../eventForm/SelectCard";
import { ProgressMarks, StepFooter, StepTopBar } from "../eventForm/StepChrome";
import { useTheme } from "../../hooks/useTheme";
import { Section, Caption, layout } from "./Section";

export function Controls() {
  const { t } = useTranslation();
  const buttonUse = t("playground.buttonUse", { returnObjects: true }) as Record<string, string>;
  const sizes = t("playground.sizes", { returnObjects: true }) as Record<string, string>;

  const { tokens: c } = useTheme();
  const [toggle, setToggle] = useState(true);
  const [choice, setChoice] = useState("walk");
  const [tag, setTag] = useState(true);
  const [step, setStep] = useState(1);
  const [password, setPassword] = useState("");
  const options = [{ key: "walk", label: t("playground.walk") }, { key: "ride", label: t("playground.ride") }];
  return <>
    <Section name="buttons">{(["primary", "inverse", "secondary", "ghost", "danger", "night"] as const).map(variant => <View key={variant} style={variant === "night" ? { backgroundColor: c.night, padding: 12, borderRadius: 20 } : undefined}>
      <Caption>{buttonUse[variant]}</Caption>
      <Button title={t("playground.action")} variant={variant} onPress={() => setToggle(v => !v)} />
    </View>)}
      <View style={layout.row}>{(["large", "medium", "small"] as const).map(size => <View key={size}><Caption>{sizes[size]}</Caption><Button title={t("playground.action")} size={size} style={{ minHeight: 48 }} variant="secondary" onPress={() => {}} /></View>)}</View>
      <Caption>{t("playground.buttonUse.states")}</Caption>
      <Button title={t("playground.disabled")} disabled variant="secondary" onPress={() => {}} />
      <Button title={t("playground.loading")} loading variant="inverse" onPress={() => {}} />
    </Section>
    <Section name="fields">
      <Input label={t("playground.field")} hint={t("playground.fieldHint")} />
      <Input label={t("auth.fields.password")} isPassword autoComplete="current-password" textContentType="password" />
      <Input label={t("playground.field")} editable={false} value={t("playground.disabled")} />
      <Input label={t("playground.field")} error={t("playground.fieldError")} />
      <FormTextField label={t("auth.fields.password")} isPassword autoComplete="new-password" textContentType="newPassword" value={password} onChangeText={setPassword} hint={t("playground.fieldHint")} />
      <FormTextField label={t("auth.fields.email")} keyboardType="email-address" autoComplete="email" errors={[t("auth.validation.emailInvalid")]} />
    </Section>
    <Section name="tags"><View style={layout.row}>
      {(["default", "selected", "outline"] as const).map(variant => <View key={variant}><Caption>{variant}</Caption><Tag label={t("playground.walk")} variant={variant} /></View>)}
      {tag && <Tag label={t("playground.ride")} onRemove={() => setTag(false)} />}
      {(["default", "success", "warning", "error", "info", "purple", "highlight"] as const).map(variant => <View key={variant}><Caption>{variant}</Caption><Badge label={t("playground.walk")} variant={variant} /></View>)}
    </View><View style={layout.row}>{(["owner", "admin", "moderator", "member"] as const).map(role => <RoleBadge key={role} role={role} />)}<RoleBadge role="admin" size="sm" /></View>
      <VisibilityBadge visibility="public_request" /><VisibilityBadge visibility="private_invite" size="sm" />
    </Section>
    <Section name="avatars"><View style={layout.row}><Avatar name={t("playground.person")} /><Avatar shape="community" name={t("playground.community")} />
      <View style={{ backgroundColor: c.night, padding: 16, borderRadius: 20 }}><Avatar tone="night" name={t("playground.person")} /><Avatar tone="night" shape="community" name={t("playground.community")} /></View>
    </View></Section>
    <Section name="rows"><ListItem title={t("playground.person")} description={t("playground.fieldHint")} leading={<Avatar name={t("playground.person")} />} divider onPress={() => setToggle(v => !v)} />
      <ListItem title={t("playground.community")} description={t("playground.sample")} leading={<Avatar shape="community" name={t("playground.community")} />} divider />
      <ListItem title={t("playground.disabled")} disabled onPress={() => {}} divider />
      <ListItem title={t("playground.remove")} destructive onPress={() => setTag(false)} divider />
      <ToggleRow label={t("playground.toggle")} value={toggle} onChange={setToggle} /><ToggleRow label={t("playground.disabled")} value={false} disabled onChange={() => {}} />
      <SegmentedControl options={options} value={choice} onChange={setChoice} accessibilityLabel={t("playground.choice")} />
    </Section>
    <Section name="steps"><StepTopBar onClose={() => setStep(1)} saveLabel={t("playground.save")} onSave={() => setStep(1)} />
      <ProgressMarks step={step} />
      <SelectCards options={options.map(o => ({ value: o.key, title: o.label, subtitle: t("playground.fieldHint") }))} value={choice} onChange={setChoice} />
      <StepFooter hint={t("playground.next")} primaryTitle={t("common.continue")} primaryVariant="inverse" onPrimary={() => setStep(s => s % 3 + 1)} onBack={step > 1 ? () => setStep(s => s - 1) : undefined} />
    </Section>
  </>;
}
