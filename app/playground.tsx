import { ScrollView, View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Button, Input, Card, Avatar, Badge, Tag, Sheet } from "../components/ui";
import { typography } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { useState } from "react";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import type { ThemeTokens } from "../theme";

export default function Playground() {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [sheetVisible, setSheetVisible] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Colors</Text>
        <View style={styles.colorGrid}>
          {Object.entries(c).map(([name, value]) => (
            <View key={name} style={styles.colorSwatch}>
              <View style={[styles.swatch, { backgroundColor: value }]} />
              <Text style={styles.swatchLabel}>
                {name}
              </Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Typography</Text>
        {Object.keys(typography.sizes).map((key) => (
          <Text key={key} style={{ fontSize: typography.sizes[key as keyof typeof typography.sizes], color: c.textPrimary, marginBottom: 4 }}>
            {key}: {typography.sizes[key as keyof typeof typography.sizes]}px — El alto valle nos llama
          </Text>
        ))}

        <Text style={styles.sectionTitle}>Spacing</Text>
        <View style={styles.spacingGrid}>
          {Object.entries(spacing).map(([key, value]) => (
            <View key={key} style={styles.spacingItem}>
              <View style={{ width: value, height: value, backgroundColor: c.brand, borderRadius: 2 }} />
              <Text style={styles.swatchLabel}>{key}: {value}px</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Button</Text>
        <Button title="Primary (Coral)" onPress={() => {}} variant="primary" style={styles.buttonSpacing} />
        <Button title="Secondary (Purple)" onPress={() => {}} variant="secondary" style={styles.buttonSpacing} />
        <Button title="Ghost" onPress={() => {}} variant="ghost" style={styles.buttonSpacing} />
        <Button title="Disabled" onPress={() => {}} disabled style={styles.buttonSpacing} />
        <Button title="Loading" onPress={() => {}} loading style={styles.buttonSpacing} />

        <Text style={styles.sectionTitle}>Input</Text>
        <Input label="Name" placeholder="Enter your name" />
        <Input label="Password" placeholder="Enter password" isPassword />
        <Input label="Error state" placeholder="Something wrong" error="This field is required" />

        <Text style={styles.sectionTitle}>Card</Text>
        <Card onPress={() => {}} style={styles.buttonSpacing}>
          <Text style={{ color: c.textPrimary, fontSize: typography.sizes.base, fontWeight: typography.weights.semibold }}>Touchable Card</Text>
          <Text style={{ color: c.textSecondary, fontSize: typography.sizes.sm, marginTop: 4 }}>Press me to see feedback</Text>
        </Card>

        <Text style={styles.sectionTitle}>Avatar</Text>
        <View style={styles.row}>
          <Avatar name="Camilo Mezú" size={48} />
          <Avatar name="María García" size={64} style={styles.avatarGap} />
          <Avatar size={80} style={styles.avatarGap} />
        </View>

        <Text style={styles.sectionTitle}>Badge</Text>
        <View style={styles.row}>
          <Badge label="Default" variant="default" />
          <Badge label="Success" variant="success" style={styles.avatarGap} />
          <Badge label="Warning" variant="warning" style={styles.avatarGap} />
          <Badge label="Error" variant="error" style={styles.avatarGap} />
          <Badge label="Purple" variant="purple" style={styles.avatarGap} />
        </View>

        <Text style={styles.sectionTitle}>Tag</Text>
        <View style={styles.row}>
          <Tag label="Mountain" />
          <Tag label="Removable" onRemove={() => {}} variant="default" />
        </View>
        <View style={[styles.row, { marginTop: spacing.sm }]}>
          <Tag label="Outline" variant="outline" />
          <Tag label="Removable outline" variant="outline" onRemove={() => {}} />
        </View>

        <Text style={styles.sectionTitle}>Sheet</Text>
        <Button title="Open Bottom Sheet" onPress={() => setSheetVisible(true)} variant="secondary" style={styles.buttonSpacing} />

        <View style={{ height: spacing["3xl"] }} />
      </ScrollView>

      <View style={styles.backButton}>
        <Button title="Go Back" onPress={() => router.back()} variant="ghost" />
      </View>

      <Sheet visible={sheetVisible} onClose={() => setSheetVisible(false)} title="Example Sheet">
        <Text style={{ color: c.textPrimary, fontSize: typography.sizes.base }}>
          This is a bottom sheet content. You can put anything here — forms, lists, actions, etc.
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
    padding: spacing.xl,
  },
  sectionTitle: {
    fontSize: typography.sizes["2xl"],
    fontWeight: typography.weights.bold,
    color: c.brand,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  colorSwatch: {
    alignItems: "center",
  },
  swatch: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
  },
  swatchLabel: {
    fontSize: typography.sizes.xs,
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  buttonSpacing: {
    marginBottom: spacing.sm,
  },
  avatarGap: {
    marginLeft: spacing.sm,
  },
  backButton: {
    padding: spacing.lg,
  },
});
