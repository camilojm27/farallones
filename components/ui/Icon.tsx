import { SymbolView, type SymbolViewProps, type SymbolWeight } from "expo-symbols";
import { MaterialSymbols_400Regular } from "@expo-google-fonts/material-symbols/400Regular";
import { MaterialSymbols_400Regular_Filled } from "@expo-google-fonts/material-symbols/400Regular_Filled";
import { loadAsync } from "expo-font";
import { Platform, type ColorValue, type StyleProp, type ViewStyle } from "react-native";

type SFSymbol = Extract<SymbolViewProps["name"], string>;
type AndroidSymbol = NonNullable<Exclude<SymbolViewProps["name"], string>["android"]>;

/**
 * The two Material Symbols fonts the app ships on Android (about 1 MB and
 * 1.4 MB). Every icon uses one of these two, so the app never pulls in
 * another weight.
 */
export const androidIconFonts = {
  outline: { name: "MaterialSymbols_400Regular", font: MaterialSymbols_400Regular as number },
  filled: { name: "MaterialSymbols_400Regular_Filled", font: MaterialSymbols_400Regular_Filled as number },
} as const;

/**
 * Loads both Android icon fonts up front (during the splash), so icons don't
 * pop in one by one on the first screen. A no-op elsewhere; a failure only
 * means icons load lazily as before.
 */
export async function preloadIconFonts(): Promise<void> {
  if (Platform.OS !== "android") return;
  const { outline, filled } = androidIconFonts;
  await loadAsync({ [outline.name]: outline.font, [filled.name]: filled.font }).catch(() => {});
}

type Entry = readonly [ios: SFSymbol, android: AndroidSymbol, filled?: "filled"];

/**
 * The app's icon set: native SF Symbols on iOS and Material Symbols on
 * Android. Names follow the outline/filled convention the app already used
 * (`people-outline` at rest, `people` when active or emphasized), so a name
 * says what it shows rather than which library draws it.
 */
const ICONS = {
  add: ["plus", "add"],
  "add-circle": ["plus.circle.fill", "add_circle", "filled"],
  "add-circle-outline": ["plus.circle", "add_circle"],
  "alert-circle": ["exclamationmark.circle.fill", "error", "filled"],
  "alert-circle-outline": ["exclamationmark.circle", "error"],
  "arrow-back": ["arrow.left", "arrow_back"],
  "auto-awesome-outline": ["sparkles", "auto_awesome"],
  "ban-outline": ["nosign", "block"],
  calendar: ["calendar", "calendar_today", "filled"],
  "calendar-outline": ["calendar", "calendar_today"],
  "call-outline": ["phone", "call"],
  "phone-portrait-outline": ["iphone", "smartphone"],
  "camera-outline": ["camera", "photo_camera"],
  car: ["car.fill", "directions_car", "filled"],
  "car-outline": ["car", "directions_car"],
  "cloud-outline": ["cloud", "cloud"],
  "car-sport": ["steeringwheel", "airline_seat_recline_normal", "filled"],
  "car-sport-outline": ["steeringwheel", "airline_seat_recline_normal"],
  "card-outline": ["creditcard", "credit_card"],
  "chatbubble-outline": ["message", "chat"],
  checkbox: ["checkmark.square.fill", "check_box", "filled"],
  checkmark: ["checkmark", "check"],
  "checkmark-circle": ["checkmark.circle.fill", "check_circle", "filled"],
  "checkmark-circle-outline": ["checkmark.circle", "check_circle"],
  "checkmark-done-outline": ["checklist.checked", "done_all"],
  "chevron-down": ["chevron.down", "keyboard_arrow_down"],
  "chevron-forward": ["chevron.right", "chevron_right"],
  "chevron-up": ["chevron.up", "keyboard_arrow_up"],
  close: ["xmark", "close"],
  "close-circle": ["xmark.circle.fill", "cancel", "filled"],
  "close-circle-outline": ["xmark.circle", "cancel"],
  "cloud-offline-outline": ["icloud.slash", "cloud_off"],
  "color-palette-outline": ["paintpalette", "palette"],
  compass: ["safari.fill", "explore", "filled"],
  "compass-outline": ["safari", "explore"],
  "construct-outline": ["hammer", "construction"],
  "contrast-outline": ["circle.lefthalf.filled", "contrast"],
  create: ["square.and.pencil", "edit", "filled"],
  "create-outline": ["square.and.pencil", "edit"],
  earth: ["globe.americas.fill", "public", "filled"],
  ellipse: ["circle.fill", "circle", "filled"],
  "ellipsis-horizontal": ["ellipsis", "more_horiz"],
  "eye-off-outline": ["eye.slash", "visibility_off"],
  "eye-outline": ["eye", "visibility"],
  "git-merge-outline": ["arrow.triangle.merge", "merge"],
  hammer: ["hammer.fill", "construction", "filled"],
  home: ["house.fill", "home", "filled"],
  "home-outline": ["house", "home"],
  image: ["photo.fill", "image", "filled"],
  "image-outline": ["photo", "image"],
  "information-circle": ["info.circle.fill", "info", "filled"],
  "information-circle-outline": ["info.circle", "info"],
  "language-outline": ["globe", "language"],
  "link-outline": ["link", "link"],
  "list-outline": ["list.bullet", "list"],
  "location-outline": ["mappin", "location_on"],
  "lock-closed": ["lock.fill", "lock", "filled"],
  "lock-closed-outline": ["lock", "lock"],
  "lock-open-outline": ["lock.open", "lock_open"],
  "log-out-outline": ["rectangle.portrait.and.arrow.right", "logout"],
  mail: ["envelope.fill", "mail", "filled"],
  "mail-outline": ["envelope", "mail"],
  "megaphone-outline": ["megaphone", "campaign"],
  "notifications-outline": ["bell", "notifications"],
  "options-outline": ["slider.horizontal.3", "tune"],
  people: ["person.2.fill", "group", "filled"],
  "people-circle-outline": ["person.2.circle", "groups"],
  "people-outline": ["person.2", "group"],
  person: ["person.fill", "person", "filled"],
  "person-add-outline": ["person.badge.plus", "person_add"],
  "person-circle": ["person.crop.circle.fill", "account_circle", "filled"],
  "person-circle-outline": ["person.crop.circle", "account_circle"],
  "person-outline": ["person", "person"],
  "person-remove-outline": ["person.badge.minus", "person_remove"],
  "pricetag-outline": ["tag", "sell"],
  "radio-button-off": ["circle", "radio_button_unchecked"],
  "radio-button-on": ["largecircle.fill.circle", "radio_button_checked"],
  "ribbon-outline": ["rosette", "workspace_premium"],
  search: ["magnifyingglass", "search"],
  "search-outline": ["magnifyingglass", "search"],
  settings: ["gearshape.fill", "settings", "filled"],
  "settings-outline": ["gearshape", "settings"],
  "share-outline": ["square.and.arrow.up", "ios_share"],
  "shield-checkmark": ["checkmark.shield.fill", "verified_user", "filled"],
  "shield-checkmark-outline": ["checkmark.shield", "verified_user"],
  "square-outline": ["square", "check_box_outline_blank"],
  star: ["star.fill", "star", "filled"],
  "star-outline": ["star", "star"],
  "swap-horizontal-outline": ["arrow.left.arrow.right", "swap_horiz"],
  ticket: ["ticket.fill", "confirmation_number", "filled"],
  "ticket-outline": ["ticket", "confirmation_number"],
  "time-outline": ["clock", "schedule"],
  "trail-sign": ["signpost.right.fill", "signpost", "filled"],
  "trash-outline": ["trash", "delete"],
  "videocam-outline": ["video", "videocam"],
  "walk-outline": ["figure.walk", "directions_walk"],
  warning: ["exclamationmark.triangle.fill", "warning", "filled"],
} as const satisfies Record<string, Entry>;

export type IconName = keyof typeof ICONS;

/** Every icon in the set, for the playground catalog. */
export const iconNames = Object.keys(ICONS) as IconName[];

export type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  /** Stroke weight on iOS. Android always uses the 400 weight it ships. */
  weight?: Extract<SymbolWeight, "regular" | "medium" | "semibold" | "bold">;
  style?: StyleProp<ViewStyle>;
};

/**
 * One icon, drawn by the platform's own symbol font. Decorative by default:
 * the control around it carries the accessible label.
 */
export function Icon({ name, size = 24, color, weight = "medium", style }: IconProps) {
  const [ios, android, filled] = ICONS[name] as Entry;
  return (
    <SymbolView
      name={{ ios, android, web: android }}
      weight={{ ios: weight, android: filled ? androidIconFonts.filled : androidIconFonts.outline }}
      size={size}
      tintColor={color}
      style={style}
    />
  );
}
