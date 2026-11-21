import { Linking, StyleSheet, Text, View, StyleProp, TextStyle, ViewStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { useThemedStyles } from "../hooks/useThemedStyles";
import type { ThemeTokens } from "../theme";
import { dialable, extraDataRows } from "../utils/extraData";

/** A phone number that opens the dialer when tapped. */
export function PhoneLink({ phone, style }: { phone: string; style?: StyleProp<TextStyle> }) {
  const styles = useThemedStyles(makeStyles);
  const { t } = useTranslation();
  const number = dialable(phone);
  return (
    <Text
      style={[style, styles.phone]}
      onPress={() => Linking.openURL(`tel:${number}`)}
      accessibilityRole="link"
      accessibilityHint={t("extraData.call")}
      suppressHighlighting={false}
    >
      {phone}
    </Text>
  );
}

/**
 * Label/value rows for an `extra_data` snapshot, for reviewers deciding on an
 * attendee or a join request. Structured values (emergency contact, identity
 * document) render one indented row per part; phones are tappable.
 */
export function ExtraDataList({
  data,
  style,
}: {
  data: Record<string, unknown> | null | undefined;
  style?: StyleProp<ViewStyle>;
}) {
  const styles = useThemedStyles(makeStyles);
  const rows = extraDataRows(data);

  if (rows.length === 0) return null;

  return (
    <View style={[styles.box, style]}>
      {rows.map((row, index) => (
        <View key={row.key} style={[styles.row, index === rows.length - 1 && styles.lastRow]}>
          {row.parts ? (
            <>
              <Text style={styles.label}>{row.label}</Text>
              {row.parts.map((part) => (
                <View key={part.key} style={styles.partRow}>
                  {part.phone ? (
                    <PhoneLink phone={part.value} style={styles.label} />
                  ) : (
                    <Text style={styles.label}>{part.value}</Text>
                  )}
                  <Text style={styles.value}>{part.label}</Text>
                </View>
              ))}
            </>
          ) : (
            <View style={styles.inline}>
              {!row.phone && <Text style={styles.label}>{row.value}</Text>}
              {row.phone ? (
                <View><PhoneLink phone={row.value ?? ""} style={styles.label} /><Text style={styles.value}>{row.label}</Text></View>
              ) : (
                <Text style={styles.value}>{row.label}</Text>
              )}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    box: {
      gap: spacing.xs,
    },
    row: {
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    lastRow: { borderBottomWidth: 0 },
    inline: { gap: spacing.xs },
    partRow: {
      flexDirection: "column",
      gap: spacing.xs,
      paddingLeft: spacing.md,
      paddingTop: spacing.xs,
    },
    label: { ...textStyles.labelMedium, color: c.textPrimary },
    value: { ...textStyles.paragraphSmall, color: c.textSecondary },
    phone: { color: c.brandStrong, textDecorationLine: "underline", minHeight: 48, paddingVertical: spacing.md },
  });
