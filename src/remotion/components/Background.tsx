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
import { oscillate } from "../../domain/motion.ts";
import type { ShortBackground } from "../../domain/short.ts";
import { msToFrames } from "../../domain/video.ts";

const DRIFT_SCALE_FROM = 1.1;
const DRIFT_SCALE_TO = 1.22;
const PAN_PERIOD_SECONDS = 26;
const PAN_AMPLITUDE_IN_PIXELS = 34;
const TILT_PERIOD_SECONDS = 34;
const TILT_AMPLITUDE_IN_PIXELS = 22;
const GRADE = "saturate(1.06) contrast(1.05) brightness(0.94)";

const COVER_STYLE = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
} as const;

type CameraMove = {
  readonly scale: number;
  readonly translateX: number;
  readonly translateY: number;
};

/** A slow push-in crossed with an off-period sway, so no loop is visible. */
const useCameraMove = (): CameraMove => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  return {
    scale: interpolate(
      frame,
      [0, durationInFrames],
      [DRIFT_SCALE_FROM, DRIFT_SCALE_TO],
      { extrapolateRight: "clamp" },
    ),
    translateX: oscillate({
      frame,
      fps,
      periodSeconds: PAN_PERIOD_SECONDS,
      from: -PAN_AMPLITUDE_IN_PIXELS,
      to: PAN_AMPLITUDE_IN_PIXELS,
    }),
    translateY: oscillate({
      frame,
      fps,
      periodSeconds: TILT_PERIOD_SECONDS,
      from: TILT_AMPLITUDE_IN_PIXELS,
      to: -TILT_AMPLITUDE_IN_PIXELS,
      phase: Math.PI / 3,
    }),
  };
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
  const { scale, translateX, translateY } = useCameraMove();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#000",
        transform: `scale(${scale}) translate(${translateX}px, ${translateY}px)`,
        filter: GRADE,
      }}
    >
      {background.kind === "video" ? (
        <LoopingVideo background={background} />
      ) : (
        <Img src={staticFile(background.src)} style={COVER_STYLE} />
      )}
    </AbsoluteFill>
  );
};
