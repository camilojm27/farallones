import { Image, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "./ui/Icon";
import { textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { radii } from "../constants/radii";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import { isOpenToAll, spotsLeft } from "../utils/events";
import i18n from "../i18n";
import type { EventDetail } from "../types";
import type { ThemeTokens } from "../theme";

/**
 * Darkens the lower part of a photo so white type stays legible on any
 * image, sky or snow included. A native CSS gradient: no extra package.
 */
export const imageScrim = {
  backgroundImage: "linear-gradient(180deg, rgba(0,0,0,0) 30%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0.82) 100%)",
} as const;

function localeTag(): string {
  return i18n.language === "en" ? "en-US" : "es-CO";
}

function dayAndMonth(iso: string): { day: string; month: string } {
  const date = new Date(iso);
  return {
    day: String(date.getDate()),
    month: date.toLocaleDateString(localeTag(), { month: "short" }).replace(".", "").toUpperCase(),
  };
}

/** "sáb 12 nov · 7:00 a. m." */
export function formatEventWhen(iso: string): string {
  const date = new Date(iso);
  const day = date.toLocaleDateString(localeTag(), { weekday: "short", day: "numeric", month: "short" });
  const time = date.toLocaleTimeString(localeTag(), { hour: "numeric", minute: "2-digit" });
  const text = `${day} · ${time}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function placeOf(event: EventDetail, online: string): string | null {
  if (event.location?.name) return event.location.name;
  return event.mode === "virtual" ? online : null;
}

/** A calendar leaf: the day large, the month above it. Sits on the photo's corner. */
function DateLeaf({ iso, style }: { iso: string; style?: StyleProp<ViewStyle> }) {
  const styles = useThemedStyles(makeStyles);
  const { day, month } = dayAndMonth(iso);
  return (
    <View style={[styles.leaf, style]}>
      <Text style={styles.leafMonth}>{month}</Text>
      <Text style={styles.leafDay}>{day}</Text>
    </View>
  );
}

function Cover({ uri, style }: { uri: string | null; style: StyleProp<ViewStyle> }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return uri ? (
    <Image source={{ uri }} style={[styles.coverFill, style as object]} resizeMode="cover" />
  ) : (
    <View style={[styles.coverFill, styles.coverPlaceholder, style]}>
      <Icon name="trail-sign" size={36} color={c.textMuted} />
    </View>
  );
}

function MetaOnImage({ icon, text }: { icon: IconName; text: string }) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.metaItem}>
      <Icon name={icon} size={14} color={c.onImageMuted} />
      <Text style={styles.metaOnImage} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

/** The "open to all" chip: the one fact a non-member needs before tapping. */
export function AccessChip({ event, onImage = false }: { event: EventDetail; onImage?: boolean }) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const open = isOpenToAll(event);
  return (
    <View style={[styles.chip, onImage ? styles.chipOnImage : open ? styles.chipOpen : styles.chipMembers]}>
      <Icon
        name={open ? "earth" : "lock-closed"}
        size={12}
        color={onImage ? c.textPrimary : open ? c.successText : c.textSecondary}
      />
      <Text
        style={[
          styles.chipText,
          { color: onImage ? c.textPrimary : open ? c.successText : c.textSecondary },
        ]}
      >
        {open ? t("events.openToAll") : t("events.membersOnly")}
      </Text>
    </View>
  );
}

/**
 * The featured event: a tall photo card with everything on the image, and
 * a call to action in the corner, the way a poster sells a plan.
 */
export function EventHeroCard({ event, onPress }: { event: EventDetail; onPress: () => void }) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const place = placeOf(event, t("events.online"));
  const registered = !!event.registration;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={event.title}
      style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
    >
      <Cover uri={event.cover_image_url} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, imageScrim]} pointerEvents="none" />

      <View style={styles.heroTop}>
        <DateLeaf iso={event.starts_at} />
        <AccessChip event={event} onImage />
      </View>

      <View style={styles.heroBottom}>
        {event.community && (
          <Text style={styles.eyebrowOnImage} numberOfLines={1}>
            {event.community.name}
          </Text>
        )}
        <Text style={styles.heroTitle} numberOfLines={2}>
          {event.title}
        </Text>
        <View style={styles.metaRow}>
          <MetaOnImage icon="time-outline" text={formatEventWhen(event.starts_at)} />
          {place && <MetaOnImage icon="location-outline" text={place} />}
        </View>
        <View style={styles.heroFooter}>
          <View style={styles.goingPill}>
            <Icon name="people" size={14} color={c.onImage} />
            <Text style={styles.goingText}>{t("events.going", { count: event.attendee_count })}</Text>
          </View>
          <View style={[styles.cta, registered && styles.ctaDone]}>
            {registered && <Icon name="checkmark" size={14} color={c.textPrimary} weight="bold" />}
            <Text style={styles.ctaText}>{registered ? t("events.registered") : t("events.attend")}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** A carousel tile: a wide photo with the title set on it. */
export function EventTile({ event, onPress }: { event: EventDetail; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={event.title}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <Cover uri={event.cover_image_url} style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, imageScrim]} pointerEvents="none" />
      <DateLeaf iso={event.starts_at} style={styles.tileLeaf} />
      <View style={styles.tileBody}>
        <Text style={styles.tileTitle} numberOfLines={2}>
          {event.title}
        </Text>
        {event.community && (
          <Text style={styles.metaOnImage} numberOfLines={1}>
            {event.community.name}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

/**
 * A list row: square photo on the left, the facts on the right. Dense enough
 * to scan a dozen events, with the access chip so "can I go?" is answered
 * before the tap.
 */
export function EventRow({ event, onPress }: { event: EventDetail; onPress: () => void }) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const place = placeOf(event, t("events.online"));
  const left = spotsLeft(event);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.thumb}>
        <Cover uri={event.cover_image_url} style={StyleSheet.absoluteFill} />
        {event.registration && (
          <View style={styles.thumbBadge}>
            <Icon name="checkmark" size={12} color={c.onAction} weight="bold" />
          </View>
        )}
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowWhen} numberOfLines={1}>
          {formatEventWhen(event.starts_at)}
        </Text>
        <Text style={styles.rowTitle} numberOfLines={2}>
          {event.title}
        </Text>
        <Text style={styles.rowMeta} numberOfLines={1}>
          {[event.community?.name, place].filter(Boolean).join(" · ")}
        </Text>
        <View style={styles.rowFooter}>
          <AccessChip event={event} />
          <Text style={styles.rowCount} numberOfLines={1}>
            {left === 0
              ? t("events.full")
              : left !== null
                ? t("events.spotsLeft", { count: left })
                : t("events.going", { count: event.attendee_count })}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    pressed: {
      opacity: 0.85,
      transform: [{ scale: 0.985 }],
    },
    coverFill: {
      width: "100%",
      height: "100%",
      backgroundColor: c.surfaceMuted,
    },
    coverPlaceholder: {
      alignItems: "center",
      justifyContent: "center",
    },

    leaf: {
      width: 48,
      paddingVertical: spacing.xs,
      borderRadius: radii.sm,
      backgroundColor: c.surface,
      alignItems: "center",
    },
    leafMonth: {
      ...textStyles.labelXSmall,
      fontSize: 10,
      lineHeight: 12,
      color: c.dangerText,
      letterSpacing: 0.5,
    },
    leafDay: {
      ...textStyles.headingXSmall,
      lineHeight: 24,
      color: c.textPrimary,
    },

    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
      borderRadius: radii.pill,
      alignSelf: "flex-start",
    },
    chipOnImage: {
      backgroundColor: c.surface,
    },
    chipOpen: {
      backgroundColor: c.successSubtle,
    },
    chipMembers: {
      backgroundColor: c.surfaceMuted,
    },
    chipText: {
      ...textStyles.labelXSmall,
      fontSize: 11,
      lineHeight: 14,
    },

    hero: {
      height: 400,
      borderRadius: radii.lg + spacing.xs,
      overflow: "hidden",
      backgroundColor: c.surfaceMuted,
      justifyContent: "space-between",
    },
    heroTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      padding: spacing.lg,
    },
    heroBottom: {
      padding: spacing.lg,
      gap: spacing.xs,
    },
    eyebrowOnImage: {
      ...textStyles.labelXSmall,
      color: c.onImageMuted,
      textTransform: "uppercase",
      letterSpacing: 0.6,
    },
    heroTitle: {
      ...textStyles.headingMedium,
      color: c.onImage,
    },
    metaRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      columnGap: spacing.md,
      rowGap: 2,
    },
    metaItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      maxWidth: "100%",
    },
    metaOnImage: {
      ...textStyles.paragraphSmall,
      color: c.onImageMuted,
      flexShrink: 1,
    },
    heroFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: spacing.md,
    },
    goingPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      paddingHorizontal: spacing.md,
      height: 36,
      borderRadius: radii.pill,
      backgroundColor: "rgba(255,255,255,0.18)",
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: "rgba(255,255,255,0.35)",
    },
    goingText: {
      ...textStyles.labelSmall,
      color: c.onImage,
    },
    cta: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      paddingHorizontal: spacing.xl,
      height: 40,
      borderRadius: radii.pill,
      backgroundColor: c.action,
    },
    ctaDone: {
      backgroundColor: c.surface,
      paddingHorizontal: spacing.lg,
    },
    ctaText: {
      ...textStyles.labelMedium,
      color: c.onAction,
    },

    tile: {
      width: 240,
      height: 168,
      borderRadius: radii.lg,
      overflow: "hidden",
      backgroundColor: c.surfaceMuted,
      justifyContent: "flex-end",
    },
    tileLeaf: {
      position: "absolute",
      top: spacing.md,
      left: spacing.md,
    },
    tileBody: {
      padding: spacing.md,
      gap: 2,
    },
    tileTitle: {
      ...textStyles.labelLarge,
      color: c.onImage,
    },

    row: {
      flexDirection: "row",
      gap: spacing.md,
      paddingVertical: spacing.md,
    },
    thumb: {
      width: 104,
      height: 104,
      borderRadius: radii.md,
      overflow: "hidden",
      backgroundColor: c.surfaceMuted,
    },
    thumbBadge: {
      position: "absolute",
      top: spacing.xs,
      right: spacing.xs,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: c.action,
      alignItems: "center",
      justifyContent: "center",
    },
    rowBody: {
      flex: 1,
      gap: 2,
    },
    rowWhen: {
      ...textStyles.labelXSmall,
      color: c.brand,
    },
    rowTitle: {
      ...textStyles.labelMedium,
      color: c.textPrimary,
    },
    rowMeta: {
      ...textStyles.paragraphSmall,
      color: c.textSecondary,
    },
    rowFooter: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      marginTop: spacing.xs,
    },
    rowCount: {
      ...textStyles.paragraphXSmall,
      color: c.textMuted,
      flexShrink: 1,
    },
  });
