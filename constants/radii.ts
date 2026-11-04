/**
 * Corner radii. Base keeps corners modest and consistent: controls (buttons,
 * inputs) share one radius, containers (cards, tiles) a slightly larger one,
 * and only chips, avatars and badges go fully round.
 */
export const radii = {
  xs: 4,
  /** Buttons, inputs, small tiles. */
  sm: 8,
  /** Cards and grouped lists. */
  md: 12,
  /** Sheets and hero media. */
  lg: 16,
  pill: 999,
} as const;
