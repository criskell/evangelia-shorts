import type { Theme } from "./verse.ts";

const BACKGROUND_QUERIES: Record<Theme, readonly string[]> = {
  esperanca: [
    "sunrise over mountains",
    "golden hour clouds",
    "light through forest",
  ],
  medo: ["calm ocean at dawn", "lighthouse calm sea", "quiet lake mist"],
  ansiedade: [
    "gentle waves slow motion",
    "wheat field breeze",
    "soft clouds timelapse",
  ],
  fe: ["mountain peak clouds", "starry night sky", "sunbeam through trees"],
  gratidao: [
    "autumn forest sunlight",
    "flower field sunset",
    "warm sunset meadow",
  ],
  perdao: ["rain on leaves", "river flowing forest", "morning fog valley"],
  forca: ["ocean waves cliff", "storm clouds mountain", "waterfall rocks"],
  paz: ["still lake reflection", "calm beach sunset", "quiet forest stream"],
  amor: ["sunset horizon sea", "soft light meadow", "cherry blossom breeze"],
  proposito: [
    "path through forest",
    "road through mountains",
    "open horizon sunrise",
  ],
};

const SOUNDTRACK_QUERIES: readonly string[] = [
  "calm ambient music",
  "peaceful piano",
  "soft ambient pad",
  "meditation music",
  "gentle acoustic guitar",
  "slow cinematic strings",
];

export const backgroundQueriesFor = (theme: Theme): readonly string[] =>
  BACKGROUND_QUERIES[theme];

export const soundtrackQueries = (): readonly string[] => SOUNDTRACK_QUERIES;
