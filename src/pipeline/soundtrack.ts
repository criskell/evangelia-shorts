import { copyFile, mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { mixVolumeFor, soundtrackOffsetMs } from "../domain/audio-mix.ts";
import type { Result } from "../domain/result.ts";
import { fail, succeed } from "../domain/result.ts";
import { pickBySeed } from "../domain/selection.ts";
import { soundtrackQueries } from "../domain/theme.ts";
import { describeError } from "../infra/errors.ts";
import { probeDurationMs, probeMeanVolumeDb } from "../infra/media/audio.ts";
import { downloadToCache } from "../infra/media/download.ts";
import type { MusicSearch } from "../infra/music/openverse.ts";
import { toStaticPath } from "./workspace.ts";

export type SoundtrackRequest = {
  readonly localPath: string | null;
  readonly search: MusicSearch | null;
  readonly cacheDirectory: string;
  readonly seed: number;
};

export type ResolvedSoundtrack = {
  readonly src: string;
  readonly credit: string;
  readonly volume: number;
  readonly offsetMs: number;
};

const LOCAL_CREDIT = "local soundtrack";
const MEASUREMENT_WINDOW_MS = 30_000;

const describeBed = async (
  fileName: string,
  credit: string,
  cacheDirectory: string,
  skipIntro: boolean,
): Promise<ResolvedSoundtrack> => {
  const filePath = join(cacheDirectory, fileName);
  const duration = await probeDurationMs(filePath);
  const offsetMs =
    skipIntro && duration.ok ? soundtrackOffsetMs(duration.value) : 0;
  const measured = await probeMeanVolumeDb(
    filePath,
    offsetMs,
    MEASUREMENT_WINDOW_MS,
  );

  return {
    src: toStaticPath(fileName),
    credit,
    offsetMs,
    volume: mixVolumeFor(measured.ok ? measured.value : Number.NaN),
  };
};

const adoptLocalTrack = async (
  localPath: string,
  cacheDirectory: string,
): Promise<Result<ResolvedSoundtrack>> => {
  try {
    const fileName = basename(localPath);
    await mkdir(cacheDirectory, { recursive: true });
    await copyFile(localPath, join(cacheDirectory, fileName));

    return succeed(
      await describeBed(fileName, LOCAL_CREDIT, cacheDirectory, false),
    );
  } catch (error) {
    return fail(
      `Could not use the soundtrack ${localPath}: ${describeError(error)}`,
    );
  }
};

const fetchCalmTrack = async (
  request: SoundtrackRequest,
  search: MusicSearch,
): Promise<Result<ResolvedSoundtrack>> => {
  const query = pickBySeed(soundtrackQueries(), request.seed);
  const tracks = await search(query);

  if (!tracks.ok) {
    return tracks;
  }

  if (tracks.value.length === 0) {
    return fail(`No CC0 or CC-BY track on Openverse for "${query}".`);
  }

  const track = pickBySeed(tracks.value, request.seed);
  const downloaded = await downloadToCache(
    track.url,
    request.cacheDirectory,
    track.extension,
  );

  if (!downloaded.ok) {
    return downloaded;
  }

  return succeed(
    await describeBed(
      downloaded.value,
      track.credit,
      request.cacheDirectory,
      true,
    ),
  );
};

export const resolveSoundtrack = async (
  request: SoundtrackRequest,
): Promise<Result<ResolvedSoundtrack | null>> => {
  if (request.localPath !== null) {
    return adoptLocalTrack(request.localPath, request.cacheDirectory);
  }

  if (request.search === null) {
    return succeed(null);
  }

  return fetchCalmTrack(request, request.search);
};
