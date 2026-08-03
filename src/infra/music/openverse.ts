import { z } from "zod";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";

export type MusicTrack = {
  readonly url: string;
  readonly credit: string;
  readonly extension: string;
};

export type MusicSearch = (
  query: string,
) => Promise<Result<readonly MusicTrack[]>>;

const SEARCH_URL = "https://api.openverse.org/v1/audio/";
const RESULTS_PER_PAGE = 20;

const USABLE_LICENSES = new Set(["cc0", "by"]);
const REQUESTED_LICENSES = "cc0,by";

const MINIMUM_DURATION_MS = 30_000;
const MAXIMUM_DURATION_MS = 600_000;

const EXTENSION_BY_FILETYPE: Record<string, string> = {
  mp3: ".mp3",
  mp32: ".mp3",
  wav: ".wav",
  ogg: ".ogg",
  oga: ".ogg",
  flac: ".flac",
};

const trackSchema = z.object({
  url: z.string().url(),
  title: z.string().nullish(),
  creator: z.string().nullish(),
  license: z.string(),
  filetype: z.string().nullish(),
  duration: z.number().nullish(),
  attribution: z.string().nullish(),
  mature: z.boolean().nullish(),
});

const searchResponseSchema = z.object({
  results: z.array(trackSchema),
});

type TrackPayload = z.infer<typeof trackSchema>;

const extensionFor = (track: TrackPayload): string | null =>
  EXTENSION_BY_FILETYPE[track.filetype?.toLowerCase() ?? ""] ?? null;

const hasUsableDuration = (track: TrackPayload): boolean =>
  track.duration != null &&
  track.duration >= MINIMUM_DURATION_MS &&
  track.duration <= MAXIMUM_DURATION_MS;

const creditFor = (track: TrackPayload): string =>
  track.attribution ??
  `"${track.title ?? "untitled"}" by ${track.creator ?? "unknown"} (CC ${track.license.toUpperCase()})`;

export const selectUsableTracks = (
  tracks: readonly TrackPayload[],
): readonly MusicTrack[] =>
  tracks.flatMap((track) => {
    const extension = extensionFor(track);

    if (
      extension === null ||
      track.mature === true ||
      !USABLE_LICENSES.has(track.license.toLowerCase()) ||
      !hasUsableDuration(track)
    ) {
      return [];
    }

    return [{ url: track.url, credit: creditFor(track), extension }];
  });

export const createOpenverseSearch = (): MusicSearch => {
  return async (query) => {
    try {
      const url = new URL(SEARCH_URL);
      url.searchParams.set("q", query);
      url.searchParams.set("license", REQUESTED_LICENSES);
      url.searchParams.set("page_size", String(RESULTS_PER_PAGE));

      const response = await fetch(url);

      if (!response.ok) {
        return fail(
          `Openverse answered ${response.status} for "${query}": ${await response.text()}`,
        );
      }

      const payload = searchResponseSchema.parse(await response.json());

      return succeed(selectUsableTracks(payload.results));
    } catch (error) {
      return fail(`Openverse search failed: ${describeError(error)}`);
    }
  };
};
