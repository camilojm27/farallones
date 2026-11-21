import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing } from '../constants/spacing';
import { tabBarFootprint } from '../constants/tabBar';

/**
 * Room a tab screen leaves at the end of its scrollable content, and the
 * height above which floating pieces (the ticket bar, Android's create
 * button) sit.
 *
 * The bar is drawn over the screen (the iOS capsule so content shows through
 * the glass; Android's bar to run under the system inset), so the navigator
 * reserves no space for it. Screens pad by its footprint plus a little slack
 * so the last item never sits under it.
 */
export function useTabBarClearance(): number {
    const insets = useSafeAreaInsets();
    return tabBarFootprint(insets) + spacing.lg;
}
