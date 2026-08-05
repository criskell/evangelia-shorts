import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { moteField, oscillate } from "../../domain/motion.ts";
import type { Mote } from "../../domain/motion.ts";
import { COLORS } from "../theme.ts";

const MOTE_COUNT = 28;
const SWAY_PERIOD_SECONDS = 7;
const TWINKLE_PERIOD_SECONDS = 3.5;

type MotesProps = {
  readonly seed: number;
};

const positionOf = (
  mote: Mote,
  frame: number,
  fps: number,
  size: { readonly width: number; readonly height: number },
): { readonly left: number; readonly top: number } => {
  const progress = ((frame / fps) % mote.periodSeconds) / mote.periodSeconds;
  const sway = oscillate({
    frame,
    fps,
    periodSeconds: SWAY_PERIOD_SECONDS,
    from: -mote.swayRatio,
    to: mote.swayRatio,
    phase: mote.phase,
  });

  const rise = (mote.yRatio - progress * mote.riseRatio + 1) % 1;

  return {
    left: (mote.xRatio + sway) * size.width,
    top: rise * size.height,
  };
};

/** Slow specks of light drifting upward, so the frame never sits still. */
export const Motes: React.FC<MotesProps> = ({ seed }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const motes = moteField(MOTE_COUNT, seed);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {motes.map((mote, index) => {
        const { left, top } = positionOf(mote, frame, fps, { width, height });
        const twinkle = oscillate({
          frame,
          fps,
          periodSeconds: TWINKLE_PERIOD_SECONDS,
          from: 0.35,
          to: 1,
          phase: mote.phase,
        });

        return (
          <div
            key={`${index}-${mote.xRatio}`}
            style={{
              position: "absolute",
              left,
              top,
              width: mote.radius * 2,
              height: mote.radius * 2,
              borderRadius: "50%",
              backgroundColor: COLORS.mote,
              opacity: mote.opacity * twinkle,
              filter: `blur(${mote.radius * 0.6}px)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
