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

/**
 * Geometry the floating bar and the screens underneath it have to agree on.
 * The bar is absolutely positioned, so nothing reserves room for it: every
 * scrollable tab screen has to leave the same gap at the end of its content.
 */
export const FLOATING_NAV = {
    height: 54,
    /** How far the drawn peaks reach above the pill. */
    ridgeOverhang: 22,
    /** Air over the system navigation. */
    gap: 24,
    /** Tighter air where the system already reserves a lot of room. */
    tightGap: 12,
    /** Above this inset the system bar counts as tall (Android three-button). */
    tallSystemBar: 30,
};

/**
 * Where the floating bar sits above the bottom of the screen.
 *
 * Android draws edge to edge, so the pill would otherwise sit underneath the
 * navigation buttons. Where the system already reserves a lot of room the bar
 * leans closer to it, so it never climbs toward the middle of the screen;
 * where it reserves little (gesture navigation, the iOS home indicator) the
 * bar keeps its full air.
 */
export function floatingNavBottom(safeAreaBottom: number): number {
    const gap =
        safeAreaBottom > FLOATING_NAV.tallSystemBar ? FLOATING_NAV.tightGap : FLOATING_NAV.gap;

    return safeAreaBottom + gap;
}
