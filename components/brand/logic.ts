/**
 * The decisions behind the brand pieces, kept free of React so they can be
 * tested directly: how a date block reads, which stamp a state gets, how
 * many seat marks to draw and which cover an event without a photo shows.
 */
import type { ThemeTokens } from "../../theme";

// ---------------------------------------------------------------------------
// Date block

const LOCALE_TAGS: Record<string, string> = { es: "es-CO", en: "en-US" };

export type DateBlockParts = {
  /** Three-letter month, uppercase, no period ("NOV", "SEP"). */
  month: string;
  /** Day of the month without padding ("7", "23"). */
  day: string;
  /** The full date for screen readers ("sábado, 23 de noviembre"). */
  label: string;
};

/** Reads an ISO timestamp in the device's time zone, in the app language. */
export function dateBlockParts(iso: string, language: string): DateBlockParts | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const tag = LOCALE_TAGS[language] ?? LOCALE_TAGS.es;
  const month = new Intl.DateTimeFormat(tag, { month: "short" })
    .format(date)
    .replace(/\./g, "")
    .trim()
    .slice(0, 3)
    .toLocaleUpperCase(tag);
  const label = new Intl.DateTimeFormat(tag, { weekday: "long", day: "numeric", month: "long" }).format(date);
  return { month, day: String(date.getDate()), label };
}

// ---------------------------------------------------------------------------
// Stamp

export type StampKind = "going" | "waitlist" | "pending";

type ColorRole = keyof ThemeTokens;

export type StampSpec = {
  /** Translation key of the stamp's word. */
  labelKey: "brand.stamp.going" | "brand.stamp.waitlist" | "brand.stamp.pending";
  /** Degrees; each state leans its own way (guide, section 6). */
  rotation: number;
  fill: ColorRole;
  ink: ColorRole;
  /** The paper stamp also carries a solid outer ring in its ink. */
  outlined: boolean;
  /** The stamp face: always the condensed Bold, so every stamp reads with the same weight. */
  face: "display";
};

const STAMPS: Record<StampKind, StampSpec> = {
  going: { labelKey: "brand.stamp.going", rotation: -9, fill: "spice", ink: "onSpice", outlined: false, face: "display" },
  waitlist: {
    labelKey: "brand.stamp.waitlist",
    rotation: 6,
    fill: "action",
    ink: "onAction",
    outlined: false,
    face: "display",
  },
  // Montaña with white ink, the same in both modes: the fourth brand color
  // completes the set (Ají, Alba, Montaña) and reads on light and dark pages.
  pending: {
    labelKey: "brand.stamp.pending",
    rotation: -6,
    fill: "stampPending",
    ink: "onStampPending",
    outlined: false,
    face: "display",
  },
};

export function stampSpec(kind: StampKind): StampSpec {
  return STAMPS[kind];
}

// ---------------------------------------------------------------------------
// Seats

/** Above this many seats the row groups into proportional marks. */
export const MAX_SEAT_MARKS = 40;

export type SeatMarks = { filled: number; total: number };

/**
 * How many marks to draw, and how many of them are taken. Returns null for
 * an event without a seat limit: then only the sentence is shown. Rounding
 * never hides the extremes: one person shows at least one mark, and a row
 * with a free seat never looks full.
 */
export function seatMarks(taken: number, capacity: number | null | undefined): SeatMarks | null {
  if (capacity == null || !Number.isFinite(capacity) || capacity <= 0) return null;
  const total = Math.min(Math.floor(capacity), MAX_SEAT_MARKS);
  const used = Math.max(0, Math.min(taken, capacity));
  let filled = Math.round((used / capacity) * total);
  if (used > 0 && filled === 0) filled = 1;
  if (used < capacity && filled === total) filled = total - 1;
  return { filled, total };
}

// ---------------------------------------------------------------------------
// Generated cover

export type RidgeColorway = "action" | "spice" | "brand";

const COLORWAYS: readonly RidgeColorway[] = ["action", "spice", "brand"];

/** The same event always gets the same sky: Alba, Ají or light Montaña. */
export function ridgeColorway(seed: number): RidgeColorway {
  const n = Number.isFinite(seed) ? Math.abs(Math.trunc(seed)) : 0;
  return COLORWAYS[n % COLORWAYS.length];
}
