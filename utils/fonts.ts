import { loadAsync } from "expo-font";
import { IBMPlexSans_400Regular } from "@expo-google-fonts/ibm-plex-sans/400Regular";
import { IBMPlexSans_600SemiBold } from "@expo-google-fonts/ibm-plex-sans/600SemiBold";
import { IBMPlexSans_700Bold } from "@expo-google-fonts/ibm-plex-sans/700Bold";
import { IBMPlexSansCondensed_600SemiBold } from "@expo-google-fonts/ibm-plex-sans-condensed/600SemiBold";
import { IBMPlexSansCondensed_700Bold } from "@expo-google-fonts/ibm-plex-sans-condensed/700Bold";
import { fonts } from "../constants/typography";

/** The five IBM Plex faces, keyed by the family names `textStyles` asks for. */
export const appFonts = {
  [fonts.display]: IBMPlexSansCondensed_700Bold as number,
  [fonts.displayCompact]: IBMPlexSansCondensed_600SemiBold as number,
  [fonts.regular]: IBMPlexSans_400Regular as number,
  [fonts.semibold]: IBMPlexSans_600SemiBold as number,
  [fonts.bold]: IBMPlexSans_700Bold as number,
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
