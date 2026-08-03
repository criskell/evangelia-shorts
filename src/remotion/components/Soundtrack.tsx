import {
  Audio,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { ShortInput } from "../../domain/short.ts";
import { msToFrames } from "../../domain/video.ts";

const FADE_DURATION_MS = 1600;

type SoundtrackProps = {
  readonly soundtrack: NonNullable<ShortInput["soundtrack"]>;
};

export const Soundtrack: React.FC<SoundtrackProps> = ({ soundtrack }) => {
  const { durationInFrames } = useVideoConfig();

  const frame = useCurrentFrame();
  const fade = Math.max(1, msToFrames(FADE_DURATION_MS));

  const fadeIn = interpolate(frame, [0, fade], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - fade, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <Audio
      src={staticFile(soundtrack.src)}
      volume={soundtrack.volume * fadeIn * fadeOut}
      trimBefore={msToFrames(soundtrack.offsetMs)}
      loop
    />
  );
};
