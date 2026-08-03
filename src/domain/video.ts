export const VIDEO_FORMAT = {
  width: 1080,
  height: 1920,
  fps: 30,
} as const;

export const SAFE_AREA = {
  top: 200,
  bottom: 320,
  horizontal: 96,
} as const;

const LEAD_IN_MS = 700;
const PAUSE_BETWEEN_SEGMENTS_MS = 800;
const TAIL_OUT_MS = 1400;

export type NarrationDurations = {
  readonly verseMs: number;
  readonly reflectionMs: number;
};

export type ShortTimeline = {
  readonly verseAudioStartFrame: number;
  readonly reflectionAudioStartFrame: number;
  readonly totalFrames: number;
};

export const msToFrames = (milliseconds: number): number =>
  Math.round((milliseconds / 1000) * VIDEO_FORMAT.fps);

export const framesToMs = (frames: number): number =>
  (frames / VIDEO_FORMAT.fps) * 1000;

export const buildTimeline = (durations: NarrationDurations): ShortTimeline => {
  const verseAudioStartFrame = msToFrames(LEAD_IN_MS);
  const reflectionAudioStartFrame =
    verseAudioStartFrame +
    msToFrames(durations.verseMs) +
    msToFrames(PAUSE_BETWEEN_SEGMENTS_MS);
  const totalFrames =
    reflectionAudioStartFrame +
    msToFrames(durations.reflectionMs) +
    msToFrames(TAIL_OUT_MS);

  return { verseAudioStartFrame, reflectionAudioStartFrame, totalFrames };
};
