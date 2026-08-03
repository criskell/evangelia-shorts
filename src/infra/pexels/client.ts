import { z } from "zod";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";

export type BackgroundClip = {
  readonly url: string;
  readonly credit: string;
};

export type BackgroundSearch = (
  query: string,
) => Promise<Result<readonly BackgroundClip[]>>;

const SEARCH_URL = "https://api.pexels.com/videos/search";
const RESULTS_PER_PAGE = 15;
const MINIMUM_HEIGHT = 1920;
const MP4_FILE_TYPE = "video/mp4";

const videoFileSchema = z.object({
  link: z.string().url(),
  width: z.number().positive(),
  height: z.number().positive(),
  file_type: z.string(),
});

const searchResponseSchema = z.object({
  videos: z.array(
    z.object({
      user: z.object({ name: z.string() }),
      video_files: z.array(videoFileSchema),
    }),
  ),
});

type VideoFile = z.infer<typeof videoFileSchema>;

const isPortraitMp4 = (file: VideoFile): boolean =>
  file.file_type === MP4_FILE_TYPE && file.height > file.width;

export const selectPortraitFile = (
  files: readonly VideoFile[],
): VideoFile | null => {
  const portrait = files.filter(isPortraitMp4);
  const byAscendingHeight = portrait
    .filter((file) => file.height >= MINIMUM_HEIGHT)
    .toSorted((left, right) => left.height - right.height);
  const byDescendingHeight = portrait.toSorted(
    (left, right) => right.height - left.height,
  );

  return byAscendingHeight[0] ?? byDescendingHeight[0] ?? null;
};

export const createPexelsSearch = (apiKey: string): BackgroundSearch => {
  return async (query) => {
    try {
      const url = new URL(SEARCH_URL);
      url.searchParams.set("query", query);
      url.searchParams.set("orientation", "portrait");
      url.searchParams.set("per_page", String(RESULTS_PER_PAGE));

      const response = await fetch(url, {
        headers: { Authorization: apiKey },
      });

      if (!response.ok) {
        return fail(
          `Pexels answered ${response.status} for "${query}": ${await response.text()}`,
        );
      }

      const payload = searchResponseSchema.parse(await response.json());
      const clips = payload.videos.flatMap((video) => {
        const file = selectPortraitFile(video.video_files);
        return file === null
          ? []
          : [{ url: file.link, credit: video.user.name }];
      });

      return succeed(clips);
    } catch (error) {
      return fail(`Pexels search failed: ${describeError(error)}`);
    }
  };
};
