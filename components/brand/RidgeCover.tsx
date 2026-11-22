import type { ReactNode } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, G, Path, Rect } from "react-native-svg";
import { posterArt } from "../../theme/tokens";
import { ridgeColorway } from "./logic";

/** The drawing's own canvas; it scales to fill any box. */
const WIDTH = 390;
const HEIGHT = 300;

interface RidgeCoverProps {
  /** Usually the event id: the same event always gets the same sky. */
  seed: number;
  /** Laid over the cover (title, date block, stamp). */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * The generated cover (guide, section 6): the Farallones ridge in three
 * layers over a flat sky, for events without a photo, so an event never
 * looks empty. Drawn as vectors and anchored to the bottom of its box: a
 * wide box loses sky, a tall one loses the sides, and the ridge always
 * shows. The same in light and dark, as posters are.
 */
/**
 * The drawing is decoration. react-native-svg hands its props to the DOM on
 * web, where only aria-hidden is valid; the native props would warn there.
 */
const HIDDEN_FROM_ASSISTIVE_TECH =
  Platform.OS === "web"
    ? ({ "aria-hidden": true } as const)
    : ({ accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" } as const);

export function RidgeCover({ seed, children, style }: RidgeCoverProps) {
  const colorway = ridgeColorway(seed);
  const { sky, sun } = posterArt.skies[colorway];
  // Every third cover is mirrored, so neighbours in a list don't repeat.
  const mirrored = colorway === "brand";

  return (
    <View style={[styles.frame, { backgroundColor: sky }, style]}>
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMax slice"
        {...HIDDEN_FROM_ASSISTIVE_TECH}
      >
        <Rect width={WIDTH} height={HEIGHT} fill={sky} />
        <G transform={mirrored ? `translate(${WIDTH} 0) scale(-1 1)` : undefined}>
          <Circle cx={292} cy={84} r={44} fill={sun} />
          <Path d="M0 150 L60 100 L105 132 L170 58 L215 114 L260 84 L330 138 L390 98 V300 H0Z" fill={posterArt.ridgeFar} />
          <Path d="M0 186 L70 140 L130 172 L200 116 L255 162 L310 136 L390 182 V300 H0Z" fill={posterArt.ridgeMid} />
          <Path d="M0 214 L90 174 L160 200 L240 164 L320 200 L390 184 V300 H0Z" fill={posterArt.ridgeNear} />
        </G>
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: "hidden",
  },
});
