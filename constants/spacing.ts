import { Platform } from 'react-native';

/**
 * The 4-point grid (guide, section 5). `screen` is the side gutter: 24 on
 * iOS, 20 on Android.
 */
export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    '2xl': 32,
    '3xl': 48,
    '4xl': 64,
    screen: Platform.OS === 'ios' ? 24 : 20,
} as const;
