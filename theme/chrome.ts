import type { PaletteName } from './tokens';

/**
 * A palette is not only color. Two products can share every token and still
 * feel different because their navigation sits in a different place, carries
 * a different amount of information and admits a different amount of
 * decoration. `chrome` is that second axis: the form a palette gives the app's
 * furniture, kept separate from `ThemeTokens` so those stay purely color.
 */

/**
 * `floating` — a detached island above the content, inset from every edge.
 * `anchored` — system-style chrome fixed to the bottom edge, full width.
 */
export type NavPosture = 'floating' | 'anchored';

export type Chrome = {
  nav: NavPosture;
  /** Text labels under the tab icons. */
  navLabels: boolean;
  /** The hand-drawn mountain ridge over the tab bar. */
  navRidge: boolean;
};

export const chrome: Record<PaletteName, Chrome> = {
  // Aventura reads as a trail marker staked in the ground: it floats, it is
  // hand-drawn, and it trusts four familiar icons to speak for themselves.
  aventura: { nav: 'floating', navLabels: false, navRidge: true },

  // Sobrio reads as an instrument panel: it belongs to the device rather than
  // to the page, names every destination, and carries no ornament at all.
  sobrio: { nav: 'anchored', navLabels: true, navRidge: false },
};
