import { Platform } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { spacing } from './spacing';

/**
 * Geometry of the tab bar, shared by the bar itself and by the screens,
 * the ticket bar and the floating button that have to stay clear of it.
 *
 * iOS floats a glass capsule above the home indicator. Android anchors a
 * full-width Material bar to the bottom edge, running under the system
 * navigation inset (guide, section 8).
 */
export const FLOATING_TAB_BAR = Platform.OS === 'ios';

export const tabBar = {
    /** The capsule on iOS; the Material bar (without the inset) on Android. */
    height: FLOATING_TAB_BAR ? 64 : 80,
    sideMargin: spacing.lg,
    /** Widest the capsule gets on a tablet before it stops stretching. */
    maxWidth: 440,
} as const;

/**
 * Distance from the screen's bottom edge to the bar. On iOS the capsule tucks
 * slightly into the home-indicator inset, like the system bar, and keeps a
 * small margin elsewhere. Android's bar sits on the edge.
 */
export function tabBarBottomOffset(insets: Pick<EdgeInsets, 'bottom'>): number {
    return FLOATING_TAB_BAR ? Math.max(insets.bottom - spacing.sm, spacing.md) : 0;
}

/** Full height the bar takes from the bottom edge, inset included. */
export function tabBarFootprint(insets: Pick<EdgeInsets, 'bottom'>): number {
    return FLOATING_TAB_BAR ? tabBar.height + tabBarBottomOffset(insets) : tabBar.height + insets.bottom;
}
