import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import type { ShortInput } from "../domain/short.ts";
import { timelineFor } from "../domain/short.ts";
import { Background } from "./components/Background.tsx";
import { KaraokeCaptions } from "./components/KaraokeCaptions.tsx";
import { Soundtrack } from "./components/Soundtrack.tsx";
import { VerseCard } from "./components/VerseCard.tsx";
import { Vignette } from "./components/Vignette.tsx";

export const VerseShort: React.FC<ShortInput> = (input) => {
  const timeline = timelineFor(input);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <Background background={input.background} />
      <Vignette />

      {input.soundtrack !== null && (
        <Soundtrack soundtrack={input.soundtrack} />
      )}

      <Sequence from={timeline.verseAudioStartFrame}>
        <Audio src={staticFile(input.verseNarration.src)} />
        <VerseCard verse={input.verse} />
      </Sequence>

      <Sequence from={timeline.reflectionAudioStartFrame}>
        <Audio src={staticFile(input.reflectionNarration.src)} />
        <KaraokeCaptions captions={input.captions} />
      </Sequence>
    </AbsoluteFill>
  );
};
