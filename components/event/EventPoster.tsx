import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Icon } from "../ui/Icon";
import { Glass, GlassGroup, IconButton } from "../ui";
import { AccessChip, PosterArt } from "../EventCards";
import { DISPLAY_MAX_FONT_SCALE, textStyles } from "../../constants/typography";
import { spacing } from "../../constants/spacing";
import { useTheme } from "../../hooks/useTheme";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { EventDetail } from "../../types";
import type { ThemeTokens } from "../../theme";

/** Tall enough that the poster sets the mood before any fact does. */
export const POSTER_HEIGHT = 400;
/** How far the panel rides up over the poster. */
export const PANEL_OVERLAP = 28;
/** The detail stamp hangs this far below the poster's bottom edge. */
export const STAMP_HANG = 34;
export const STAMP_SIZE = 128;

interface EventPosterProps {
  event: EventDetail;
  /** A stamp hangs off the bottom-right corner, so the caption leaves room for it. */
  stamped: boolean;
  /** Top safe-area inset, to place the controls. */
  topInset: number;
  onBack: () => void;
  onShare?: () => void;
  onMenu?: () => void;
}

/**
 * The full-width poster at the top of event detail (guide, section 7):
 * photo or generated cover, the access chip, community and title, and the
 * floating controls.
 */
export function EventPoster({ event, stamped, topInset, onBack, onShare, onMenu }: EventPosterProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.hero}>
      <PosterArt event={event} />
      <View style={[styles.caption, stamped && styles.captionBesideStamp]}>
        {/* With a stamp on the poster, the stamp is the state: no chip. */}
        {!stamped && <AccessChip event={event} onImage />}
        {event.community && (
          <Text style={styles.community} numberOfLines={1}>
            {event.community.name}
          </Text>
        )}
        <Text
          style={styles.title}
          accessibilityRole="header"
          maxFontSizeMultiplier={DISPLAY_MAX_FONT_SCALE}
          numberOfLines={3}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {event.title}
        </Text>
      </View>
      <PosterControls
        top={topInset + spacing.sm}
        onPhoto={!!event.cover_image_url}
        onBack={onBack}
        onShare={onShare}
        onMenu={onMenu}
      />
    </View>
  );
}

/**
 * The controls over the poster. iOS floats round glass buttons, the neighbors
 * on the right melting together; Android prints bare 48-point icons, like a
 * Material top bar. Icons are white over a photo and Noche over a generated
 * cover, whose sky is always light.
 */
function PosterControls({
  top,
  onPhoto,
  onBack,
  onShare,
  onMenu,
}: {
  top: number;
  onPhoto: boolean;
  onBack: () => void;
  onShare?: () => void;
  onMenu?: () => void;
}) {
  const { t } = useTranslation();
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);

  if (Platform.OS === "ios") {
    return (
      <View style={[styles.controls, { top }]}>
        <GlassButton icon="arrow-back" label={t("common.back")} onPress={onBack} />
        <GlassGroup spacing={spacing.sm} style={styles.controlsRight}>
          {onShare && <GlassButton icon="share-outline" label={t("event.share")} onPress={onShare} />}
          {onMenu && <GlassButton icon="ellipsis-horizontal" label={t("event.organizerMenu")} onPress={onMenu} />}
        </GlassGroup>
      </View>
    );
  }

  const ink = onPhoto ? c.onImage : c.onAction;
  return (
    <View style={[styles.controls, styles.controlsMaterial, { top }]}>
      <IconButton icon="arrow-back" variant="plain" size={48} color={ink} accessibilityLabel={t("common.back")} onPress={onBack} />
      <View style={styles.controlsRight}>
        {onShare && (
          <IconButton icon="share-outline" variant="plain" size={48} color={ink} accessibilityLabel={t("event.share")} onPress={onShare} />
        )}
        {onMenu && (
          <IconButton
            icon="ellipsis-horizontal"
            variant="plain"
            size={48}
            color={ink}
            accessibilityLabel={t("event.organizerMenu")}
            onPress={onMenu}
          />
        )}
      </View>
    </View>
  );
}

function GlassButton({
  icon,
  label,
  onPress,
}: {
  icon: "arrow-back" | "share-outline" | "ellipsis-horizontal";
  label: string;
  onPress: () => void;
}) {
  const { tokens: c } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <Glass isInteractive style={styles.glassButton}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} style={styles.glassPress}>
        <Icon name={icon} size={20} color={c.textPrimary} />
      </Pressable>
    </Glass>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    hero: {
      height: POSTER_HEIGHT,
      backgroundColor: c.surfaceMuted,
      overflow: "hidden",
    },
    caption: {
      position: "absolute",
      left: spacing.screen,
      right: spacing.screen,
      bottom: PANEL_OVERLAP + spacing.lg,
      gap: spacing.sm,
    },
    // The stamp hangs off the bottom-right corner: the caption sits above it
    // and keeps the full width, so a title never breaks mid-word.
    captionBesideStamp: {
      bottom: PANEL_OVERLAP + STAMP_SIZE - spacing['2xl'],
    },
    community: {
      ...textStyles.paragraphSmall,
      color: c.onImageMuted,
    },
    title: {
      ...textStyles.headingLarge,
      color: c.onImage,
    },
    controls: {
      position: "absolute",
      left: spacing.lg,
      right: spacing.lg,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    controlsMaterial: {
      left: spacing.xs,
      right: spacing.xs,
    },
    controlsRight: {
      flexDirection: "row",
      gap: spacing.sm,
    },
    glassButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
    },
    glassPress: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
  });
