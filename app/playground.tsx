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
import { EventHeroCard, EventRow, EventTile } from "../components/EventCards";
import type { EventDetail } from "../types";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { radii } from "../constants/radii";
import { useState } from "react";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";

/** Developer reference for the Base-style design system. Not localized. */
/** Offline sample data so the event cards can be reviewed without a backend. */
const sampleEvent = (overrides: Partial<EventDetail>): EventDetail => ({
  id: 1,
  slug: "sample",
  title: "Caminata al Páramo de las Hermosas",
  description: null,
  cover_image_url: "https://picsum.photos/seed/farallones-paramo/900/700",
  share_url: null,
  community: { id: 1, slug: "sample", name: "Senderistas del Valle" },
  creator_id: 1,
  mode: "in_person",
  location: { name: "Parque Natural Farallones", address: null, lat: null, lng: null },
  virtual_url: null,
  starts_at: new Date(Date.now() + 3 * 86_400_000).toISOString(),
  ends_at: null,
  timezone: null,
  visibility: "public_open",
  status: "published",
  capacity: null,
  attendee_count: 24,
  requires_transport: false,
  has_ended: false,
  ...overrides,
});

const SAMPLE_EVENTS: EventDetail[] = [
  sampleEvent({}),
  sampleEvent({
    id: 2,
    title: "Rodada nocturna por la ciudad",
    cover_image_url: "https://picsum.photos/seed/farallones-bici/900/700",
    community: { id: 2, slug: "bici", name: "Bici Cali" },
    visibility: "public_with_community_membership",
    capacity: 30,
    attendee_count: 27,
    starts_at: new Date(Date.now() + 6 * 86_400_000).toISOString(),
  }),
  sampleEvent({
    id: 3,
    title: "Yoga al amanecer",
    cover_image_url: null,
    registration: { id: 1, status: "going", verification_status: null },
    starts_at: new Date(Date.now() + 9 * 86_400_000).toISOString(),
  }),
];

export default function Playground() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [sheetVisible, setSheetVisible] = useState(false);

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <SectionHeader title="Event cards" />
        <View style={{ gap: spacing.lg }}>
          <EventHeroCard event={SAMPLE_EVENTS[0]} onPress={() => {}} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
            {SAMPLE_EVENTS.map((event) => (
              <EventTile key={event.id} event={event} onPress={() => {}} />
            ))}
          </ScrollView>
          <View>
            {SAMPLE_EVENTS.map((event) => (
              <EventRow key={event.id} event={event} onPress={() => {}} />
            ))}
          </View>
        </View>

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
