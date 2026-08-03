const SOUNDTRACK_TARGET_DB = -38;

const MINIMUM_VOLUME = 0.02;
const MAXIMUM_VOLUME = 1;
const FALLBACK_VOLUME = 0.12;

const DECIBELS_PER_DECADE = 20;
const VOLUME_PRECISION = 1000;

const INTRO_SKIP_RATIO = 0.2;
const MAXIMUM_INTRO_SKIP_MS = 45_000;

const clamp = (value: number, lowest: number, highest: number): number =>
  Math.min(Math.max(value, lowest), highest);

export const mixVolumeFor = (measuredDb: number): number => {
  if (!Number.isFinite(measuredDb)) {
    return FALLBACK_VOLUME;
  }

  const gain =
    10 ** ((SOUNDTRACK_TARGET_DB - measuredDb) / DECIBELS_PER_DECADE);
  const bounded = clamp(gain, MINIMUM_VOLUME, MAXIMUM_VOLUME);

  return Math.round(bounded * VOLUME_PRECISION) / VOLUME_PRECISION;
};

export const soundtrackOffsetMs = (trackDurationMs: number): number =>
  Math.min(
    Math.round(trackDurationMs * INTRO_SKIP_RATIO),
    MAXIMUM_INTRO_SKIP_MS,
  );
