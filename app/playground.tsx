import { ScrollView, View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  Button,
  IconButton,
  Input,
  Card,
  Avatar,
  Badge,
  Tag,
  Sheet,
  ListItem,
  Divider,
  Notice,
  SectionHeader,
  Icon,
} from "../components/ui";
import { iconNames } from "../components/ui/Icon";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { radii } from "../constants/radii";
import { useState } from "react";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";

/** Developer reference for the Base-style design system. Not localized. */
export default function Playground() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [sheetVisible, setSheetVisible] = useState(false);

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <SectionHeader title="Colors" />
        <View style={styles.colorGrid}>
          {Object.entries(c).map(([name, value]) => (
            <View key={name} style={styles.colorSwatch}>
              <View style={[styles.swatch, { backgroundColor: value }]} />
              <Text style={styles.swatchLabel} numberOfLines={2}>
                {name}
              </Text>
            </View>
          ))}
        </View>

        <SectionHeader title="Type scale" />
        {Object.entries(textStyles).map(([name, style]) => (
          <Text key={name} style={[style, { color: c.textPrimary, marginBottom: spacing.xs }]}>
            {name} — El alto valle
          </Text>
        ))}

        <SectionHeader title="Spacing" />
        <View style={styles.spacingGrid}>
          {Object.entries(spacing).map(([key, value]) => (
            <View key={key} style={styles.spacingItem}>
              <View style={{ width: value, height: value, backgroundColor: c.brand, borderRadius: 2 }} />
              <Text style={styles.swatchLabel}>
                {key}: {value}
              </Text>
            </View>
          ))}
        </View>

        <SectionHeader title="Radii" />
        <View style={styles.row}>
          {Object.entries(radii).map(([key, value]) => (
            <View key={key} style={styles.spacingItem}>
              <View style={[styles.radiusBox, { borderRadius: Math.min(value, 28) }]} />
              <Text style={styles.swatchLabel}>{key}</Text>
            </View>
          ))}
        </View>

        <SectionHeader title="Icons" />
        <View style={styles.colorGrid}>
          {iconNames.map((name) => (
            <View key={name} style={styles.colorSwatch}>
              <Icon name={name} size={24} color={c.textPrimary} />
              <Text style={styles.swatchLabel} numberOfLines={2}>
                {name}
              </Text>
            </View>
          ))}
        </View>

        <SectionHeader title="Button" />
        <View style={styles.stack}>
          <Button title="Primary" onPress={() => {}} />
          <Button title="Secondary" onPress={() => {}} variant="secondary" />
          <Button title="Ghost" onPress={() => {}} variant="ghost" />
          <Button title="Danger" onPress={() => {}} variant="danger" />
          <Button title="With icon" icon="add" onPress={() => {}} size="medium" />
          <View style={styles.row}>
            <Button title="Small" size="small" onPress={() => {}} />
            <Button title="Small" size="small" variant="secondary" onPress={() => {}} />
          </View>
          <Button title="Disabled" onPress={() => {}} disabled />
          <Button title="Loading" onPress={() => {}} loading />
        </View>

        <SectionHeader title="IconButton" />
        <View style={styles.row}>
          <IconButton icon="arrow-back" accessibilityLabel="Back" onPress={() => {}} />
          <IconButton icon="close" accessibilityLabel="Close" onPress={() => {}} variant="plain" />
          <View style={styles.onImage}>
            <IconButton icon="share-outline" accessibilityLabel="Share" onPress={() => {}} variant="onImage" />
          </View>
        </View>

        <SectionHeader title="Input" />
        <Input label="Name" placeholder="Enter your name" hint="As it appears on your ID" />
        <Input label="Password" placeholder="Enter password" isPassword />
        <Input label="Error state" placeholder="Something wrong" error="This field is required" />

        <SectionHeader title="Notice" />
        <View style={styles.stack}>
          <Notice message="Informational message" />
          <Notice kind="positive" message="You're registered" />
          <Notice kind="warning" title="Pending verification" message="An organizer will review it." />
          <Notice kind="negative" message="Something went wrong" />
        </View>

        <SectionHeader title="ListItem" />
        <ListItem leading="person-outline" title="With icon" description="And a description" onPress={() => {}} divider />
        <ListItem leading={<Avatar name="María García" size={40} />} title="With avatar" trailing={<Badge label="Admin" variant="info" />} divider />
        <ListItem leading="log-out-outline" title="Destructive" destructive onPress={() => {}} />

        <Divider variant="thick" style={styles.bleed} />

        <SectionHeader title="Card" />
        <View style={styles.stack}>
          <Card onPress={() => {}}>
            <Text style={[textStyles.labelMedium, { color: c.textPrimary }]}>Outlined card</Text>
            <Text style={[textStyles.paragraphSmall, { color: c.textSecondary }]}>Press me</Text>
          </Card>
          <Card variant="filled">
            <Text style={[textStyles.labelMedium, { color: c.textPrimary }]}>Filled card</Text>
          </Card>
        </View>

        <SectionHeader title="Avatar" />
        <View style={styles.row}>
          <Avatar name="Camilo Mezú" size={40} />
          <Avatar name="María García" size={56} />
          <Avatar size={72} />
        </View>

        <SectionHeader title="Badge" />
        <View style={styles.row}>
          <Badge label="Default" />
          <Badge label="Success" variant="success" />
          <Badge label="Warning" variant="warning" />
          <Badge label="Error" variant="error" />
          <Badge label="Info" variant="info" />
          <Badge label="Purple" variant="purple" />
          <Badge label="Highlight" variant="highlight" />
        </View>

        <SectionHeader title="Tag" />
        <View style={styles.row}>
          <Tag label="Mountain" />
          <Tag label="Selected" variant="selected" />
          <Tag label="Outline" variant="outline" />
          <Tag label="Removable" onRemove={() => {}} />
        </View>

        <SectionHeader title="Sheet" />
        <Button title="Open bottom sheet" onPress={() => setSheetVisible(true)} variant="secondary" />

        <View style={styles.footer}>
          <Button title="Go back" onPress={() => router.back()} variant="ghost" />
        </View>
      </ScrollView>

      <Sheet visible={sheetVisible} onClose={() => setSheetVisible(false)} title="Example sheet">
        <Text style={[textStyles.paragraphMedium, { color: c.textPrimary }]}>
          Bottom sheet content. Forms, lists, actions.
        </Text>
        <View style={{ height: spacing["3xl"] }} />
      </Sheet>
    </SafeAreaView>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    scroll: {
      paddingHorizontal: spacing.screen,
      paddingBottom: spacing["3xl"],
    },
    stack: {
      gap: spacing.sm,
    },
    colorGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.md,
    },
    colorSwatch: {
      alignItems: "center",
      width: 72,
    },
    swatch: {
      width: 56,
      height: 56,
      borderRadius: radii.sm,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.border,
    },
    swatchLabel: {
      ...textStyles.paragraphXSmall,
      color: c.textSecondary,
      marginTop: spacing.xs,
      textAlign: "center",
    },
    spacingGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.md,
      alignItems: "flex-end",
    },
    spacingItem: {
      alignItems: "center",
    },
    radiusBox: {
      width: 56,
      height: 56,
      backgroundColor: c.surfaceMuted,
      borderWidth: 2,
      borderColor: c.brand,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      flexWrap: "wrap",
      gap: spacing.sm,
    },
    onImage: {
      padding: spacing.sm,
      borderRadius: radii.sm,
      backgroundColor: c.brand,
    },
    bleed: {
      marginHorizontal: -spacing.screen,
      marginTop: spacing.lg,
    },
    footer: {
      marginTop: spacing.xl,
    },
  });
