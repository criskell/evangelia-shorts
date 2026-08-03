import { AbsoluteFill } from "remotion";

const GRADIENT = [
  "rgba(0, 0, 0, 0.78) 0%",
  "rgba(0, 0, 0, 0.42) 30%",
  "rgba(0, 0, 0, 0.34) 55%",
  "rgba(0, 0, 0, 0.82) 100%",
].join(", ");

export const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{ backgroundImage: `linear-gradient(180deg, ${GRADIENT})` }}
  />
);
