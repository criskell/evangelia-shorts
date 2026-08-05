import { useCurrentFrame, useVideoConfig } from "remotion";
import { PALETTE } from "../../domain/palette.ts";

const HEIGHT_IN_PIXELS = 5;

/** A quiet hint of how much is left, so the viewer stays to the last word. */
export const ProgressLine: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progress = Math.min(1, frame / Math.max(1, durationInFrames));

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: HEIGHT_IN_PIXELS,
        backgroundColor: "rgba(255, 255, 255, 0.12)",
      }}
    >
      <div
        style={{
          width: `${progress * 100}%`,
          height: "100%",
          backgroundColor: PALETTE.accent,
          opacity: 0.75,
        }}
      />
    </div>
  );
};
