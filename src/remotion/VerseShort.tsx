import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { envelopeOpacity } from "../domain/motion.ts";
import { hashToSeed } from "../domain/selection.ts";
import type { ShortInput } from "../domain/short.ts";
import { timelineFor } from "../domain/short.ts";
import { Background } from "./components/Background.tsx";
import { KaraokeCaptions } from "./components/KaraokeCaptions.tsx";
import { Motes } from "./components/Motes.tsx";
import { ProgressLine } from "./components/ProgressLine.tsx";
import { Soundtrack } from "./components/Soundtrack.tsx";
import { VerseCard } from "./components/VerseCard.tsx";
import { Vignette } from "./components/Vignette.tsx";

const FADE_IN_FRAMES = 20;
const FADE_OUT_FRAMES = 30;

export const VerseShort: React.FC<ShortInput> = (input) => {
  const timeline = timelineFor(input);
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const exposure = envelopeOpacity({
    frame,
    totalFrames: durationInFrames,
    fadeInFrames: FADE_IN_FRAMES,
    fadeOutFrames: FADE_OUT_FRAMES,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <Background background={input.background} />
      <Vignette />
      <Motes seed={hashToSeed(input.verse.reference)} />

      {input.soundtrack !== null && (
        <Soundtrack soundtrack={input.soundtrack} />
      )}

      <Sequence from={timeline.verseAudioStartFrame}>
        <Audio src={staticFile(input.verseNarration.src)} />
        <VerseCard
          verse={input.verse}
          recedeAtFrame={
            timeline.reflectionAudioStartFrame - timeline.verseAudioStartFrame
          }
        />
      </Sequence>

      <Sequence from={timeline.reflectionAudioStartFrame}>
        <Audio src={staticFile(input.reflectionNarration.src)} />
        <KaraokeCaptions captions={input.captions} />
      </Sequence>

      <ProgressLine />

      <AbsoluteFill
        style={{
          backgroundColor: "#000",
          opacity: 1 - exposure,
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};
