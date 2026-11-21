import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Icon } from "./ui/Icon";
import { DateBlock, RidgeCover, Stamp } from "./brand";
import { DISPLAY_MAX_FONT_SCALE, textStyles } from "../constants/typography";
import { spacing } from "../constants/spacing";
import { radii } from "../constants/radii";
import { useThemedStyles } from "../hooks/useThemedStyles";
import { useTheme } from "../hooks/useTheme";
import { isOpenToAll } from "../utils/events";
import { eventRowSentence, posterLine, stampKindFor } from "../utils/eventPresentation";
import type { EventDetail } from "../types";
import type { ThemeTokens } from "../theme";

/**
 * Darkens the lower part of a photo so white type stays legible on any
 * image, sky or snow included. A native CSS gradient: no extra package. The
 * only gradient the style guide allows, and only over a real photo.
 */
export function ImageScrim() {
  const { tokens: c } = useTheme();
  const veil = {
    backgroundImage: `linear-gradient(180deg, ${c.imageVeilClear} 30%, ${c.imageVeilMid} 60%, ${c.imageVeilDeep} 100%)`,
  } as const;
  return <View style={[StyleSheet.absoluteFill, veil]} pointerEvents="none" />;
}

/**
 * The art of a poster: the organizer's photo under its veil or, without one,
 * the generated ridge cover. Fills its parent.
 */
export function PosterArt({ event }: { event: Pick<EventDetail, "id" | "cover_image_url"> }) {
  if (event.cover_image_url) {
    return (
      <>
        <Image source={{ uri: event.cover_image_url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <ImageScrim />
      </>
    );
  }
  return <RidgeCover seed={event.id} style={StyleSheet.absoluteFill} />;
}

/** The "open to all" / "members only" chip: the one fact a non-member needs before tapping. */
export function AccessChip({ event, onImage = false }: { event: EventDetail; onImage?: boolean }) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const open = isOpenToAll(event);
  // On a poster the chip is white paper with Noche ink, the same in both modes.
  const ink = onImage ? c.onAction : open ? c.successText : c.textSecondary;
  return (
    <View style={[styles.chip, onImage ? styles.chipOnImage : open ? styles.chipOpen : styles.chipMembers]}>
      <Icon name={open ? "earth" : "lock-closed"} size={12} color={ink} />
      <Text style={[styles.chipText, { color: ink }]}>{open ? t("events.openToAll") : t("events.membersOnly")}</Text>
    </View>
  );
}

/**
 * The featured event as a poster (guide, section 6): the date block top
 * left, the viewer's stamp (or the open chip) top right, and community,
 * title and one sentence of time and place at the bottom. The whole card is
 * the button.
 */
export function EventHeroCard({ event, onPress }: { event: EventDetail; onPress: () => void }) {
  const { t, i18n } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  const stamp = stampKindFor(event.registration);
  const line = posterLine(event, t, i18n.language);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[event.title, event.community?.name, line].filter(Boolean).join(". ")}
      style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
    >
      <View style={styles.posterClip}>
        <PosterArt event={event} />
        <DateBlock iso={event.starts_at} size="poster" tone="onPoster" style={styles.heroDate} />
        {stamp ? (
          <Stamp kind={stamp} size="poster" style={styles.heroStamp} />
        ) : isOpenToAll(event) ? (
          <View style={styles.heroChip}>
            <AccessChip event={event} onImage />
          </View>
        ) : null}
        <View style={styles.heroBottom}>
          {event.community && (
            <Text style={styles.community} numberOfLines={1}>
              {event.community.name}
            </Text>
          )}
          <Text style={styles.heroTitle} numberOfLines={2} maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}>
            {event.title}
          </Text>
          <Text style={styles.line} numberOfLines={1}>
            {line}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

/** A small poster for carousels: same rules as the featured one, in the compact cut. */
export function EventTile({ event, onPress }: { event: EventDetail; onPress: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const stamp = stampKindFor(event.registration);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[event.title, event.community?.name].filter(Boolean).join(". ")}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <PosterArt event={event} />
      <DateBlock iso={event.starts_at} size="row" tone="onPoster" style={styles.tileDate} />
      {stamp && <Stamp kind={stamp} size="small" style={styles.tileStamp} />}
      <View style={styles.tileBody}>
        <Text style={styles.tileTitle} numberOfLines={2} maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}>
          {event.title}
        </Text>
        {event.community && (
          <Text style={styles.community} numberOfLines={1}>
            {event.community.name}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

/**
 * A list row (guide, section 7): the date block, the title and one
 * supporting sentence ("Moteros del Pacífico. Quedan 4 cupos.").
 * `emphasis` paints the date in Alba, for the one featured row on a screen.
 */
export function EventRow({
  event,
  onPress,
  emphasis = false,
}: {
  event: EventDetail;
  onPress: () => void;
  emphasis?: boolean;
}) {
  const { t } = useTranslation();
  const styles = useThemedStyles(makeStyles);
  const sentence = eventRowSentence(event, t);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <DateBlock iso={event.starts_at} size="row" tone={emphasis ? "action" : "muted"} />
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={2}>
          {event.title}
        </Text>
        <Text style={styles.rowSentence} numberOfLines={2}>
          {sentence}
        </Text>
      </View>
    </Pressable>
  );
}

/** Loading silhouette of an `EventRow`: a date block and two lines. */
export function EventRowSkeleton() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.skeleton, styles.skeletonDate]} />
      <View style={styles.rowBody}>
        <View style={[styles.skeleton, styles.skeletonTitle]} />
        <View style={[styles.skeleton, styles.skeletonLine]} />
      </View>
    </View>
  );
}

/** Loading silhouette of an `EventHeroCard`. */
export function EventHeroSkeleton() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View
      style={[styles.skeleton, styles.skeletonHero]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.skeletonDateOnPoster]} />
    </View>
  );
}

const HERO_HEIGHT = 252;

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    pressed: {
      transform: [{ scale: 0.985 }],
    },

    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: spacing.md,
      paddingVertical: 6,
      borderRadius: radii.pill,
      alignSelf: "flex-start",
    },
    chipOnImage: {
      backgroundColor: c.onNight,
    },
    chipOpen: {
      backgroundColor: c.successSubtle,
    },
    chipMembers: {
      backgroundColor: c.surfaceMuted,
    },
    chipText: {
      ...textStyles.labelXSmall,
      lineHeight: 15,
    },

    // The featured poster is the one card that floats.
    hero: {
      height: HERO_HEIGHT,
      borderRadius: radii.poster,
      backgroundColor: c.surfaceMuted,
      shadowColor: c.shadow,
      shadowOpacity: 0.28,
      shadowRadius: 36,
      shadowOffset: { width: 0, height: 18 },
      elevation: 10,
    },
    posterClip: {
      flex: 1,
      borderRadius: radii.poster,
      overflow: "hidden",
    },
    heroDate: {
      position: "absolute",
      top: spacing.lg,
      left: spacing.lg,
    },
    heroStamp: {
      position: "absolute",
      top: 14,
      right: 14,
    },
    heroChip: {
      position: "absolute",
      top: spacing.lg,
      right: spacing.lg,
    },
    heroBottom: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: 18,
      paddingTop: spacing.lg,
      paddingBottom: 18,
      gap: spacing.xs,
    },
    community: {
      ...textStyles.paragraphXSmall,
      color: c.onImageMuted,
    },
    heroTitle: {
      ...textStyles.headingSmall,
      color: c.onImage,
    },
    line: {
      ...textStyles.paragraphSmall,
      color: c.onImageMuted,
    },

    tile: {
      width: 240,
      height: 168,
      borderRadius: radii.poster,
      overflow: "hidden",
      backgroundColor: c.surfaceMuted,
    },
    tileDate: {
      position: "absolute",
      top: spacing.md,
      left: spacing.md,
    },
    tileStamp: {
      position: "absolute",
      top: spacing.sm,
      right: spacing.sm,
    },
    tileBody: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      padding: spacing.lg,
      gap: 2,
    },
    tileTitle: {
      ...textStyles.headingXSmall,
      fontSize: 19,
      lineHeight: 21,
      color: c.onImage,
    },

    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      padding: spacing.md,
      marginBottom: spacing.sm,
      borderRadius: radii.card,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    rowPressed: {
      backgroundColor: c.surfaceMuted,
    },
    rowBody: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    rowTitle: {
      ...textStyles.labelMedium,
      color: c.textPrimary,
    },
    rowSentence: {
      ...textStyles.paragraphXSmall,
      color: c.textSecondary,
    },

    skeleton: {
      backgroundColor: c.skeleton,
      borderRadius: radii.xs,
    },
    skeletonDate: {
      width: 52,
      height: 56,
      borderRadius: radii.dateBlock,
    },
    skeletonTitle: {
      width: "75%",
      height: 16,
      marginBottom: spacing.xs,
    },
    skeletonLine: {
      width: "55%",
      height: 12,
    },
    skeletonHero: {
      height: HERO_HEIGHT,
      borderRadius: radii.poster,
    },
    skeletonDateOnPoster: {
      position: "absolute",
      top: spacing.lg,
      left: spacing.lg,
      width: 60,
      height: 64,
      borderRadius: radii.dateBlock,
      backgroundColor: c.surfaceMuted,
    },
  });
