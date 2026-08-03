import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadPlayfair } from "@remotion/google-fonts/PlayfairDisplay";
import { PALETTE } from "../domain/palette.ts";

const { fontFamily: serifFamily } = loadPlayfair();
const { fontFamily: sansFamily } = loadInter();

export const FONTS = {
  verse: serifFamily,
  caption: sansFamily,
} as const;

export const COLORS = {
  text: PALETTE.ink,
  activeWord: PALETTE.accent,
  reference: "rgba(255, 255, 255, 0.72)",
  textShadow: "0 4px 24px rgba(0, 0, 0, 0.75)",
} as const;
