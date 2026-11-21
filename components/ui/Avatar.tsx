import { useState } from "react";
import { View, Text, Image, StyleSheet, ViewStyle, StyleProp } from "react-native";
import { fonts } from "../../constants/typography";
import { radii } from "../../constants/radii";
import { useThemedStyles } from "../../hooks/useThemedStyles";
import type { ThemeTokens } from "../../theme";

interface AvatarProps {
  source?: { uri: string } | null;
  name?: string;
  size?: number;
  /**
   * People are round. A community is a rounded square (corner 20, scaled
   * down on small sizes so it never turns into a circle) with its initials
   * in the display face.
   */
  shape?: "person" | "community";
  /** `night` when the avatar sits on a Noche block, where the default tint disappears. */
  tone?: "default" | "night";
  style?: StyleProp<ViewStyle>;
}

const CONNECTORS = new Set(["de", "del", "la", "las", "los", "el", "y", "of", "the", "and"]);

function getInitials(name?: string): string {
  if (!name) return "?";
  // "Caminantes del Valle" reads CV, not CD: connecting words carry no initial.
  const words = name.split(" ").filter(Boolean);
  const meaningful = words.filter((word) => !CONNECTORS.has(word.toLowerCase()));
  return (meaningful.length ? meaningful : words)
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("") || "?";
}

/** Corner of a community avatar: 20 at full size, about a third of the side below that. */
export function communityRadius(size: number): number {
  return Math.min(radii.card, Math.round(size * 0.36));
}

export function Avatar({ source, name, size = 48, shape = "person", tone = "default", style }: AvatarProps) {
  const styles = useThemedStyles(makeStyles);
  const community = shape === "community";
  const frame = {
    width: size,
    height: size,
    borderRadius: community ? communityRadius(size) : size / 2,
  };
  // A broken or unreachable image falls back to the initials instead of
  // leaving an empty hole where the avatar should be.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showImage = !!source?.uri && source.uri !== failedUri;

  return (
    <View style={[styles.container, frame, style]}>
      {showImage ? (
        <Image source={source} style={[styles.image, frame]} onError={() => setFailedUri(source.uri)} />
      ) : (
        <View
          style={[community ? styles.communityPlaceholder : styles.placeholder, frame, tone === "night" && styles.nightPlaceholder]}
        >
          <Text
            style={[
              community ? styles.communityInitials : styles.initials,
              tone === "night" && styles.nightInitials,
              { fontSize: Math.round(size * (community ? 0.34 : 0.38)) },
            ]}
            maxFontSizeMultiplier={1}
          >
            {getInitials(name)}
          </Text>
        </View>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeTokens) =>
  StyleSheet.create({
    container: {
      overflow: "hidden",
    },
    image: {
      resizeMode: "cover",
    },
    placeholder: {
      backgroundColor: c.brandSubtleStrong,
      alignItems: "center",
      justifyContent: "center",
    },
    communityPlaceholder: {
      backgroundColor: c.surfaceMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    nightPlaceholder: {
      backgroundColor: c.nightRaised,
      borderWidth: 1,
      borderColor: c.nightOverlayBorder,
    },
    nightInitials: {
      color: c.onNight,
    },
    initials: {
      color: c.brandStrong,
      fontFamily: fonts.bold,
    },
    communityInitials: {
      color: c.brandStrong,
      fontFamily: fonts.display,
      letterSpacing: -0.5,
    },
  });
