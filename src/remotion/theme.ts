import { loadFont as loadCinzel } from "@remotion/google-fonts/Cinzel";
import { loadFont as loadCormorant } from "@remotion/google-fonts/CormorantGaramond";
import { loadFont as loadManrope } from "@remotion/google-fonts/Manrope";
import { PALETTE } from "../domain/palette.ts";

const { fontFamily: serifFamily } = loadCormorant();
const { fontFamily: romanFamily } = loadCinzel();
const { fontFamily: sansFamily } = loadManrope();

export const FONTS = {
  verse: serifFamily,
  reference: romanFamily,
  caption: sansFamily,
} as const;

/** Cormorant has a small x-height, so it needs more size than the domain asks. */
export const VERSE_FONT_SCALE = 1.18;

export const COLORS = {
  text: PALETTE.ink,
  activeWord: PALETTE.accent,
  reference: "rgba(255, 255, 255, 0.72)",
  textShadow: "0 4px 24px rgba(0, 0, 0, 0.75)",
  activeGlow: "0 0 34px rgba(242, 193, 78, 0.55), 0 4px 24px rgba(0, 0, 0, 0.8)",
  mote: "rgba(255, 236, 191, 0.9)",
} as const;
