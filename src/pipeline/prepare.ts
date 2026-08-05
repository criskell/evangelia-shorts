import { copyFile, mkdir, readdir } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { selectBackgroundFiles } from "../domain/background-files.ts";
import type { CaptionChunk, WordTiming } from "../domain/caption.ts";
import { groupWordsIntoChunks } from "../domain/caption.ts";
import { buildNarrationScript } from "../domain/narration.ts";
import type { Result } from "../domain/result.ts";
import { fail, succeed } from "../domain/result.ts";
import { hashToSeed, pickBySeed } from "../domain/selection.ts";
import type { ShortBackground, ShortInput } from "../domain/short.ts";
import { slugify } from "../domain/slug.ts";
import { backgroundQueriesFor } from "../domain/theme.ts";
import type { Verse } from "../domain/verse.ts";
import { describeError } from "../infra/errors.ts";
import { probeDurationMs } from "../infra/media/audio.ts";
import { downloadToCache } from "../infra/media/download.ts";
import type { BackgroundSearch } from "../infra/pexels/client.ts";
import type { SpeechSynthesizer } from "../infra/speech/index.ts";
import type { ResolvedSoundtrack } from "./soundtrack.ts";
import type { Workspace } from "./workspace.ts";
import { toStaticPath } from "./workspace.ts";

export type PreparationDependencies = {
  readonly synthesize: SpeechSynthesizer;
  readonly searchBackground: BackgroundSearch | null;
  readonly workspace: Workspace;
};

export type PreparationRequest = {
  readonly verse: Verse;
  readonly localBackground: string | null;
  readonly localBackgroundCredit: string | null;
  readonly backgroundDirectory: string | null;
  readonly soundtrack: ResolvedSoundtrack | null;
};

const LOCAL_BACKGROUND_CREDIT = "local";

type NarrationTake = {
  readonly src: string;
  readonly durationMs: number;
  readonly words: readonly WordTiming[];
};

type SegmentRequest = {
  readonly synthesize: SpeechSynthesizer;
  readonly text: string;
  readonly fileName: string;
  readonly cacheDirectory: string;
};

const VIDEO_EXTENSIONS = new Set([".mp4", ".mov", ".webm", ".mkv"]);

const toCaptionPayload = (
  chunk: CaptionChunk,
): ShortInput["captions"][number] => ({
  startMs: chunk.startMs,
  endMs: chunk.endMs,
  words: chunk.words.map((word) => ({ ...word })),
});

const backgroundKindFor = (fileName: string): ShortBackground["kind"] =>
  VIDEO_EXTENSIONS.has(extname(fileName).toLowerCase()) ? "video" : "image";

const describeBackground = async (
  fileName: string,
  cacheDirectory: string,
  credit: string,
): Promise<ShortBackground> => {
  const kind = backgroundKindFor(fileName);

  if (kind === "image") {
    return { kind, src: toStaticPath(fileName), credit, durationMs: null };
  }

  const duration = await probeDurationMs(join(cacheDirectory, fileName));

  return {
    kind,
    src: toStaticPath(fileName),
    credit,
    durationMs: duration.ok ? duration.value : null,
  };
};

const adoptLocalBackground = async (
  localPath: string,
  cacheDirectory: string,
  credit: string,
): Promise<Result<ShortBackground>> => {
  try {
    const fileName = basename(localPath);
    await mkdir(cacheDirectory, { recursive: true });
    await copyFile(localPath, join(cacheDirectory, fileName));

    return succeed(await describeBackground(fileName, cacheDirectory, credit));
  } catch {
    return fail(`Could not use the local background ${localPath}.`);
  }
};

const adoptDirectoryBackground = async (
  directory: string,
  verse: Verse,
  cacheDirectory: string,
  credit: string,
): Promise<Result<ShortBackground>> => {
  let entries: readonly string[];

  try {
    entries = await readdir(directory);
  } catch (error) {
    return fail(
      `Could not read the folder ${directory}: ${describeError(error)}`,
    );
  }

  const candidates = selectBackgroundFiles(entries);

  if (candidates.length === 0) {
    return fail(`No video or image in ${directory}.`);
  }

  const chosen = pickBySeed(candidates, hashToSeed(verse.reference));

  return adoptLocalBackground(join(directory, chosen), cacheDirectory, credit);
};

const fetchThemedBackground = async (
  verse: Verse,
  dependencies: PreparationDependencies,
): Promise<Result<ShortBackground>> => {
  const { searchBackground, workspace } = dependencies;

  if (searchBackground === null) {
    return fail(
      "No background source. Set PEXELS_API_KEY or BACKGROUND_DIR in .env, or pass --background <file> or --background-dir <folder>.",
    );
  }

  const seed = hashToSeed(verse.reference);
  const query = pickBySeed(backgroundQueriesFor(verse.theme), seed);
  const clips = await searchBackground(query);

  if (!clips.ok) {
    return clips;
  }

  if (clips.value.length === 0) {
    return fail(`No portrait video on Pexels for "${query}".`);
  }

  const clip = pickBySeed(clips.value, seed);
  const downloaded = await downloadToCache(clip.url, workspace.cacheDirectory);

  if (!downloaded.ok) {
    return downloaded;
  }

  return succeed(
    await describeBackground(
      downloaded.value,
      workspace.cacheDirectory,
      clip.credit,
    ),
  );
};

const resolveBackground = async (
  request: PreparationRequest,
  dependencies: PreparationDependencies,
): Promise<Result<ShortBackground>> => {
  const { cacheDirectory } = dependencies.workspace;
  const credit = request.localBackgroundCredit ?? LOCAL_BACKGROUND_CREDIT;

  if (request.localBackground !== null) {
    return adoptLocalBackground(
      request.localBackground,
      cacheDirectory,
      credit,
    );
  }

  if (request.backgroundDirectory !== null) {
    return adoptDirectoryBackground(
      request.backgroundDirectory,
      request.verse,
      cacheDirectory,
      credit,
    );
  }

  return fetchThemedBackground(request.verse, dependencies);
};

const synthesizeSegment = async (
  request: SegmentRequest,
): Promise<Result<NarrationTake>> => {
  await mkdir(request.cacheDirectory, { recursive: true });
  const outputPath = join(request.cacheDirectory, request.fileName);
  const take = await request.synthesize({ text: request.text, outputPath });

  if (!take.ok) {
    return take;
  }

  const duration = await probeDurationMs(outputPath);

  if (!duration.ok) {
    return duration;
  }

  return succeed({
    src: toStaticPath(request.fileName),
    durationMs: duration.value,
    words: take.value.words,
  });
};

export const prepareShort = async (
  request: PreparationRequest,
  dependencies: PreparationDependencies,
): Promise<Result<ShortInput>> => {
  const background = await resolveBackground(request, dependencies);

  if (!background.ok) {
    return background;
  }

  const script = buildNarrationScript(request.verse);
  const slug = slugify(request.verse.reference);
  const { synthesize, workspace } = dependencies;

  const verseTake = await synthesizeSegment({
    synthesize,
    text: script.verseLine,
    fileName: `${slug}-versiculo.mp3`,
    cacheDirectory: workspace.cacheDirectory,
  });

  if (!verseTake.ok) {
    return verseTake;
  }

  const reflectionTake = await synthesizeSegment({
    synthesize,
    text: script.reflectionLine,
    fileName: `${slug}-reflexao.mp3`,
    cacheDirectory: workspace.cacheDirectory,
  });

  if (!reflectionTake.ok) {
    return reflectionTake;
  }

  return succeed({
    verse: { reference: request.verse.reference, text: request.verse.text },
    background: background.value,
    verseNarration: {
      src: verseTake.value.src,
      durationMs: verseTake.value.durationMs,
    },
    reflectionNarration: {
      src: reflectionTake.value.src,
      durationMs: reflectionTake.value.durationMs,
    },
    captions: groupWordsIntoChunks(reflectionTake.value.words).map(
      toCaptionPayload,
    ),
    soundtrack: request.soundtrack,
  });
};
