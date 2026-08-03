import {
  AbsoluteFill,
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { ShortBackground } from "../../domain/short.ts";
import { msToFrames } from "../../domain/video.ts";

const DRIFT_SCALE_FROM = 1.06;
const DRIFT_SCALE_TO = 1.16;
const COVER_STYLE = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
} as const;

const useDriftScale = (): number => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  return interpolate(
    frame,
    [0, durationInFrames],
    [DRIFT_SCALE_FROM, DRIFT_SCALE_TO],
    { extrapolateRight: "clamp" },
  );
};

const LoopingVideo: React.FC<{ readonly background: ShortBackground }> = ({
  background,
}) => {
  const source = staticFile(background.src);

  if (background.durationMs === null) {
    return <OffthreadVideo src={source} muted style={COVER_STYLE} />;
  }

  return (
    <Loop durationInFrames={msToFrames(background.durationMs)}>
      <OffthreadVideo src={source} muted style={COVER_STYLE} />
    </Loop>
  );
};

export const Background: React.FC<{ readonly background: ShortBackground }> = ({
  background,
}) => {
  const scale = useDriftScale();

  return (
    <AbsoluteFill
      style={{ backgroundColor: "#000", transform: `scale(${scale})` }}
    >
      {background.kind === "video" ? (
        <LoopingVideo background={background} />
      ) : (
        <Img src={staticFile(background.src)} style={COVER_STYLE} />
      )}
    </AbsoluteFill>
  );
};
