import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../constants/spacing';
import { tabBar, tabBarBottomOffset } from '../constants/tabBar';

/**
 * Room a tab screen leaves at the end of its scrollable content.
 *
 * The tab bar floats over the screen (so content shows through the glass),
 * which means the navigator reserves no space for it. Screens pad their
 * scroll content by the capsule's height, its offset from the bottom edge,
 * and a little slack so the last item never sits under the bar.
 */
export function useTabBarClearance(): number {
    const insets = useSafeAreaInsets();
    return tabBar.height + tabBarBottomOffset(insets) + spacing.lg;
}
