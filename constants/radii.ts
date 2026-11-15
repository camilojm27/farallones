import { Platform } from 'react-native';

/**
 * Corner radii by piece (guide, section 5). Pieces differ on purpose: the
 * same radius everywhere is one of the things that makes an interface
 * generic.
 */
const roles = {
    /** A poster: event photo or generated cover. */
    poster: 28,
    /** Bottom sheets and the panel that rides over a poster. */
    sheet: Platform.OS === 'ios' ? 32 : 28,
    /** Cards and containing rows. */
    card: 20,
    /** Text fields. */
    field: 16,
    /** The date block. */
    dateBlock: 14,
    /** Buttons, chips, the ticket bar, the tab capsule. */
    pill: 999,
} as const;

export const radii = {
    ...roles,
    /** Small marks: seat ticks, progress marks, tiny badges. */
    xs: 4,
    /** Legacy key (was buttons and inputs) → `field`. */
    sm: roles.field,
    /** Legacy key (was cards and grouped lists) → `card`. */
    md: roles.card,
    /** Legacy key (was sheets and hero media) → `poster`. */
    lg: roles.poster,
} as const;
