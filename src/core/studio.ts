import { writeFile } from "node:fs/promises";
import { parse } from "node:path";
import { join, resolve } from "node:path";
import type { Result } from "../domain/result.ts";
import { fail, succeed } from "../domain/result.ts";
import type { ShortInput } from "../domain/short.ts";
import { slugify } from "../domain/slug.ts";
import type { Theme, Verse } from "../domain/verse.ts";
import type { AppConfig } from "../infra/config.ts";
import { createBibleApiGateway } from "../infra/bible/bible-api.ts";
import { loadVerses } from "../infra/content/verse-repository.ts";
import { openLibrary } from "../infra/library/sqlite-library.ts";
import { createOpenverseSearch } from "../infra/music/openverse.ts";
import { createPexelsSearch } from "../infra/pexels/client.ts";
import { createSynthesizer } from "../infra/speech/index.ts";
import { prepareShort } from "../pipeline/prepare.ts";
import { resolveSoundtrack } from "../pipeline/soundtrack.ts";
import type { Workspace } from "../pipeline/workspace.ts";
import type { GenerationEvent } from "../protocol.ts";
import type {
  BibleBook,
  BibleTranslation,
  Passage,
} from "./bible/scripture.ts";
import { parsePassageQuery } from "./bible/scripture.ts";
import type { CaptionDraft, CaptionRequest } from "./captions/prompt.ts";
import type { Writers } from "./llm/ports.ts";
import type { Library } from "../infra/library/sqlite-library.ts";
import type { ShortRecord } from "./library/records.ts";

export type GenerationRequest = {
  readonly verse: Verse;
  readonly translation: string | null;
  readonly music: boolean;
  readonly localBackground: string | null;
  readonly backgroundDirectory: string | null;
  readonly localSoundtrack: string | null;
  readonly seed: number;
  readonly outputPath: string | null;
};

export type Studio = {
  readonly workspace: Workspace;
  readonly config: AppConfig;
  readonly library: Library;
  readonly curatedVerses: () => Promise<Result<readonly Verse[]>>;
  readonly translations: () => Promise<Result<readonly BibleTranslation[]>>;
  readonly books: (
    translation: string,
  ) => Promise<Result<readonly BibleBook[]>>;
  readonly lookup: (
    reference: string,
    translation: string,
  ) => Promise<Result<Passage>>;
  readonly writeCaption: (
    request: CaptionRequest,
  ) => Promise<Result<CaptionDraft>>;
  readonly writeReflection: (
    reference: string,
    verseText: string,
  ) => Promise<Result<string>>;
  readonly generate: (
    request: GenerationRequest,
    report: (event: GenerationEvent) => void,
  ) => Promise<Result<ShortRecord>>;
  readonly close: () => void;
};

const PROGRESS_STEP = 0.1;

const throttle = (
  report: (event: GenerationEvent) => void,
): ((ratio: number) => void) => {
  let lastReported = 0;

  return (ratio) => {
    if (ratio < lastReported + PROGRESS_STEP) {
      return;
    }

    lastReported = ratio;
    report({ kind: "progress", ratio });
  };
};

const outputPathFor = (
  request: GenerationRequest,
  workspace: Workspace,
): string =>
  request.outputPath === null
    ? join(workspace.outputDirectory, `${slugify(request.verse.reference)}.mp4`)
    : resolve(request.outputPath);

const toRecord = (
  request: GenerationRequest,
  input: ShortInput,
  outputPath: string,
): ShortRecord => ({
  id: slugify(request.verse.reference),
  reference: request.verse.reference,
  verseText: request.verse.text,
  reflection: request.verse.reflection,
  translation: request.translation,
  theme: request.verse.theme as Theme | null,
  outputPath,
  durationMs:
    input.verseNarration.durationMs + input.reflectionNarration.durationMs,
  backgroundCredit: input.background.credit,
  soundtrackCredit: input.soundtrack?.credit ?? null,
  createdAt: new Date().toISOString(),
});

export const creditsPathFor = (outputPath: string): string => {
  const { dir, name } = parse(outputPath);
  return join(dir, `${name}.credits.txt`);
};

export type StudioDependencies = {
  readonly writers: Result<Writers>;
};

export const createStudio = (
  config: AppConfig,
  workspace: Workspace,
  dependencies: StudioDependencies,
): Result<Studio> => {
  const library = openLibrary(workspace.databaseFile);

  if (!library.ok) {
    return library;
  }

  const bible = createBibleApiGateway();

  return succeed({
    workspace,
    config,
    library: library.value,

    curatedVerses: () => loadVerses(workspace.versesFile),

    translations: () => bible.listTranslations(),

    books: (translation) => bible.listBooks(translation),

    lookup: async (reference, translation) => {
      const query = parsePassageQuery(reference);

      if (query === null) {
        return fail(
          `"${reference}" is not a reference. Try something like "João 3:16".`,
        );
      }

      return bible.fetchPassage(query, translation);
    },

    writeCaption: async (request) =>
      dependencies.writers.ok
        ? dependencies.writers.value.caption(request)
        : dependencies.writers,

    writeReflection: async (reference, verseText) =>
      dependencies.writers.ok
        ? dependencies.writers.value.reflection({ reference, verseText })
        : dependencies.writers,

    generate: async (request, report) => {
      const synthesizer = createSynthesizer(config.speech);

      if (!synthesizer.ok) {
        return synthesizer;
      }

      report({ kind: "verse", reference: request.verse.reference });

      const soundtrack = await resolveSoundtrack({
        localPath: request.localSoundtrack,
        search: request.music ? createOpenverseSearch() : null,
        cacheDirectory: workspace.cacheDirectory,
        seed: request.seed,
      });

      if (!soundtrack.ok) {
        report({ kind: "warning", message: `sem trilha: ${soundtrack.error}` });
      } else if (soundtrack.value !== null) {
        report({ kind: "soundtrack", credit: soundtrack.value.credit });
      }

      const input = await prepareShort(
        {
          verse: request.verse,
          localBackground: request.localBackground,
          backgroundDirectory: request.backgroundDirectory,
          soundtrack: soundtrack.ok ? soundtrack.value : null,
        },
        {
          synthesize: synthesizer.value,
          searchBackground:
            config.pexelsApiKey === null
              ? null
              : createPexelsSearch(config.pexelsApiKey),
          workspace,
        },
      );

      if (!input.ok) {
        return input;
      }

      await writeFile(
        workspace.previewPropsFile,
        `${JSON.stringify(input.value, null, 2)}\n`,
        "utf8",
      );

      const outputPath = outputPathFor(request, workspace);
      const { renderShort } = await import("../pipeline/render.ts");

      const rendered = await renderShort({
        input: input.value,
        outputPath,
        workspace,
        concurrency: config.renderConcurrency,
        onProgress: throttle(report),
      });

      if (!rendered.ok) {
        return rendered;
      }

      const record = toRecord(request, input.value, rendered.value);
      const saved = library.value.save(record);

      return saved.ok ? succeed(record) : saved;
    },

    close: () => library.value.close(),
  });
};
