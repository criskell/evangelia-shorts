const TWO_PI = Math.PI * 2;

export type RevealWindow = {
  readonly count: number;
  readonly windowFrames: number;
  readonly strideFrames: number;
};

export type Envelope = {
  readonly frame: number;
  readonly totalFrames: number;
  readonly fadeInFrames: number;
  readonly fadeOutFrames: number;
};

export type Oscillation = {
  readonly frame: number;
  readonly fps: number;
  readonly periodSeconds: number;
  readonly from: number;
  readonly to: number;
  readonly phase?: number;
};

export type Mote = {
  readonly xRatio: number;
  readonly yRatio: number;
  readonly radius: number;
  readonly riseRatio: number;
  readonly swayRatio: number;
  readonly periodSeconds: number;
  readonly phase: number;
  readonly opacity: number;
};

const FNV_OFFSET_BASIS = 2166136261;
const FNV_PRIME = 16777619;

const mix = (seed: number, salt: number): number => {
  const mixed = Math.imul(seed ^ salt, FNV_PRIME) >>> 0;
  return Math.imul(mixed ^ (mixed >>> 15), FNV_PRIME) >>> 0;
};

const unitFrom = (seed: number, salt: number): number =>
  mix(seed, salt) / 4294967296;

const between = (unit: number, from: number, to: number): number =>
  from + unit * (to - from);

/**
 * Delay of the word at `index`, shrinking the stride so the whole line has
 * appeared by the end of the window even when the verse is long.
 */
export const revealDelayFrames = (
  index: number,
  window: RevealWindow,
): number => {
  if (index <= 0 || window.count <= 1) {
    return 0;
  }

  const stride = Math.min(
    window.strideFrames,
    window.windowFrames / (window.count - 1),
  );

  return index * stride;
};

/** Opacity of a clip that fades up from black and back down at the tail. */
export const envelopeOpacity = (envelope: Envelope): number => {
  const { frame, totalFrames, fadeInFrames, fadeOutFrames } = envelope;
  const entering = fadeInFrames <= 0 ? 1 : frame / fadeInFrames;
  const framesLeft = totalFrames - frame;
  const leaving = fadeOutFrames <= 0 ? 1 : framesLeft / fadeOutFrames;

  return Math.max(0, Math.min(1, entering, leaving));
};

/** Smooth back-and-forth value, for drifts that should never look looped. */
export const oscillate = (oscillation: Oscillation): number => {
  const { frame, fps, periodSeconds, from, to } = oscillation;
  const periodFrames = Math.max(1, periodSeconds * fps);
  const angle = (frame / periodFrames) * TWO_PI + (oscillation.phase ?? 0);

  return between((Math.sin(angle) + 1) / 2, from, to);
};

/** A deterministic field of floating light specks, stable across renders. */
export const moteField = (count: number, seed: number): readonly Mote[] =>
  Array.from({ length: Math.max(0, count) }, (_unused, index) => {
    const base = mix(seed >>> 0, index + FNV_OFFSET_BASIS);

    return {
      xRatio: unitFrom(base, 1),
      yRatio: unitFrom(base, 2),
      radius: between(unitFrom(base, 3), 2, 7),
      riseRatio: between(unitFrom(base, 4), 0.06, 0.2),
      swayRatio: between(unitFrom(base, 5), -0.05, 0.05),
      periodSeconds: between(unitFrom(base, 6), 9, 22),
      phase: unitFrom(base, 7) * TWO_PI,
      opacity: between(unitFrom(base, 8), 0.16, 0.5),
    };
  });
