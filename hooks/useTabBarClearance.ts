import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FLOATING_NAV, floatingNavBottom } from '../theme';

import { useTheme } from './useTheme';

/**
 * Room a tab screen must leave at the end of its scrollable content so the
 * navigation never covers the last item.
 *
 * Aventura's bar floats over the content and reserves nothing, so the screens
 * have to account for the bar, the ridge above it and whatever the system
 * navigation takes. Sobrio's bar is part of the layout and the navigator
 * already reserves its own height, so the screen only adds a little slack.
 */
export function useTabBarClearance(): number {
    const { chrome } = useTheme();
    const insets = useSafeAreaInsets();

    if (chrome.nav !== 'floating') {
        return 16;
    }

    return floatingNavBottom(insets.bottom) + FLOATING_NAV.height + FLOATING_NAV.ridgeOverhang;
}
