import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { oscillate } from "../../domain/motion.ts";

const GRADIENT = [
  "rgba(0, 0, 0, 0.78) 0%",
  "rgba(0, 0, 0, 0.42) 30%",
  "rgba(0, 0, 0, 0.34) 55%",
  "rgba(0, 0, 0, 0.82) 100%",
].join(", ");

const BREATH_PERIOD_SECONDS = 11;
const SPOTLIGHT_FROM = 44;
const SPOTLIGHT_TO = 62;

/** The gradient that keeps the text readable, over a spotlight that breathes. */
export const Vignette: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const spread = oscillate({
    frame,
    fps,
    periodSeconds: BREATH_PERIOD_SECONDS,
    from: SPOTLIGHT_FROM,
    to: SPOTLIGHT_TO,
  });

  return (
    <>
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(circle at 50% 42%, rgba(255, 244, 214, 0.14) 0%, rgba(255, 244, 214, 0.05) ${spread}%, rgba(0, 0, 0, 0) 100%)`,
        }}
      />
      <AbsoluteFill
        style={{ backgroundImage: `linear-gradient(180deg, ${GRADIENT})` }}
      />
    </>
  );
};
