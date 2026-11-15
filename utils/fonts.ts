import { loadAsync } from "expo-font";
import { Chivo_400Regular } from "@expo-google-fonts/chivo/400Regular";
import { Chivo_600SemiBold } from "@expo-google-fonts/chivo/600SemiBold";
import { Chivo_700Bold } from "@expo-google-fonts/chivo/700Bold";
import { fonts } from "../constants/typography";

/**
 * The five text faces, keyed by the family names `textStyles` asks for. The
 * two Anybody cuts are static instances of the variable font (see
 * `assets/fonts/`), named so both platforms resolve them by name.
 */
export const appFonts = {
  [fonts.display]: require("../assets/fonts/AnybodyExpanded-ExtraBold.ttf") as number,
  [fonts.displayCompact]: require("../assets/fonts/AnybodySemiExpanded-ExtraBold.ttf") as number,
  [fonts.regular]: Chivo_400Regular as number,
  [fonts.semibold]: Chivo_600SemiBold as number,
  [fonts.bold]: Chivo_700Bold as number,
};

/** Longest the splash waits on fonts before letting the app in anyway. */
const FONT_TIMEOUT_MS = 4000;

/**
 * Loads the app's fonts during the splash. A failure or a stall is swallowed:
 * text then renders in the system face rather than keeping the app from
 * starting, and picks up the fonts if they finish loading later.
 */
export async function loadAppFonts(): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, FONT_TIMEOUT_MS);
  });
  await Promise.race([loadAsync(appFonts).catch(() => {}), timeout]);
  clearTimeout(timer);
}
