import { Platform } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { spacing } from './spacing';

/**
 * Geometry of the floating tab bar, shared by the bar itself and by the tab
 * screens that have to scroll their last item clear of it.
 */
export const tabBar = {
  /**
   * iOS packs icon and label into a slim capsule; Android stacks the label
   * under a Material 3 indicator, which needs a little more height.
   */
  height: Platform.OS === 'ios' ? 64 : 72,
  sideMargin: spacing.lg,
  /** Widest the capsule gets on a tablet before it stops stretching. */
  maxWidth: 440,
} as const;

/**
 * Distance from the screen's bottom edge to the bar. On a phone with a home
 * indicator the capsule tucks slightly into that inset, like the system bar;
 * elsewhere it keeps a small margin.
 */
export function tabBarBottomOffset(insets: Pick<EdgeInsets, 'bottom'>): number {
  return Math.max(insets.bottom - spacing.sm, spacing.md);
}
