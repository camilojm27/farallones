import { useEffect } from "react";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";
import { fonts } from "../../constants/typography";
import { radii } from "../../constants/radii";
import { useTheme } from "../../hooks/useTheme";
import { stampSpec, type StampKind } from "./logic";

export type StampSize = "small" | "poster" | "card" | "detail";

/** Diameter, inner ring inset and type sizes per size, from the mockups. */
const SIZES: Record<StampSize, { diameter: number; ring: number; word: Record<StampKind, number>; detail: number }> = {
  small: { diameter: 64, ring: 5, word: { going: 22, waitlist: 14, pending: 11 }, detail: 9 },
  poster: { diameter: 84, ring: 7, word: { going: 29, waitlist: 18, pending: 14 }, detail: 10 },
  card: { diameter: 96, ring: 8, word: { going: 33, waitlist: 21, pending: 16 }, detail: 11 },
  detail: { diameter: 128, ring: 10, word: { going: 44, waitlist: 28, pending: 22 }, detail: 13 },
};

const DROP_MS = 350;

interface StampProps {
  kind: StampKind;
  /** A second line: the date ("23 nov") or the waitlist place ("puesto 2"). */
  detail?: string;
  size?: StampSize;
  /** Plays the one-time drop when the stamp first appears (after signing up). */
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * The stamp (guide, section 6): a tilted disc with a dashed inner ring that
 * says where the person stands with an event. One per poster, on the image,
 * never inside a list row. It can drop in once; after that it stays still,
 * and with Reduce Motion it simply appears.
 */
export function Stamp({ kind, detail, size = "card", animate = false, style }: StampProps) {
  const { tokens: c } = useTheme();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const spec = stampSpec(kind);
  const dims = SIZES[size];
  const word = t(spec.labelKey);
  const fill = c[spec.fill];
  const ink = c[spec.ink];

  const progress = useSharedValue(animate && !reduceMotion ? 0 : 1);

  useEffect(() => {
    if (animate && !reduceMotion) {
      progress.value = 0;
      progress.value = withTiming(1, { duration: DROP_MS, easing: Easing.out(Easing.back(1.4)) });
      // The stamp lands: one firm tap, as the guide asks for on iOS and Android.
      const landed = setTimeout(() => {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }, DROP_MS * 0.6);
      return () => clearTimeout(landed);
    } else {
      progress.value = 1;
    }
  }, [animate, reduceMotion, progress]);

  const rotation = spec.rotation;
  const motion = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.35, 1], [0, 1, 1]),
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [-28, 0]) },
      { scale: interpolate(progress.value, [0, 1], [1.45, 1]) },
      { rotate: `${interpolate(progress.value, [0, 1], [rotation - 10, rotation])}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.disc,
        {
          width: dims.diameter,
          height: dims.diameter,
          backgroundColor: fill,
        },
        spec.outlined && { borderWidth: 2, borderColor: ink },
        motion,
        style,
      ]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={detail ? `${word}, ${detail}` : word}
    >
      <View
        pointerEvents="none"
        style={[
          styles.ring,
          {
            // The outlined stamp's rim already takes 2pt of the inset.
            top: dims.ring - (spec.outlined ? 2 : 0),
            left: dims.ring - (spec.outlined ? 2 : 0),
            right: dims.ring - (spec.outlined ? 2 : 0),
            bottom: dims.ring - (spec.outlined ? 2 : 0),
            borderColor: ink,
          },
        ]}
      />
      {/*
        One Text per line, each with the width inside the dashed ring: a long
        word ("APROBAR") shrinks to fit instead of running over the ring, and
        a word never breaks in the middle.
      */}
      {word.split(" ").map((line, index) => (
        <Text
          key={index}
          style={[
            styles.word,
            {
              fontFamily: fonts[spec.face],
              fontSize: dims.word[kind],
              lineHeight: Math.round(dims.word[kind] * 0.98),
              color: ink,
              width: dims.diameter - dims.ring * 4 - 4,
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          maxFontSizeMultiplier={1}
        >
          {line}
        </Text>
      ))}
      {!!detail && (
        <Text style={[styles.detail, { fontSize: dims.detail, lineHeight: dims.detail + 3, color: ink }]} numberOfLines={1} maxFontSizeMultiplier={1}>
          {detail}
        </Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  disc: {
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    gap: 0,
  },
  ring: {
    position: "absolute",
    borderRadius: radii.pill,
    borderWidth: 2,
    borderStyle: "dashed",
  },
  word: {
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 0.2,
  },
  detail: {
    fontFamily: fonts.bold,
    textAlign: "center",
  },
});
