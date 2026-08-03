import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { renderCaption } from "./core/captions/prompt.ts";
import { PLATFORMS, describePublications } from "./core/library/records.ts";
import type { Platform } from "./core/library/records.ts";
import { createStudio, creditsPathFor } from "./core/studio.ts";
import type { Studio } from "./core/studio.ts";
import type { Result } from "./domain/result.ts";
import { fail, succeed } from "./domain/result.ts";
import { selectVerse } from "./domain/verse-selection.ts";
import type { Theme, Verse } from "./domain/verse.ts";
import { THEMES } from "./domain/verse.ts";
import { loadEnvironmentFile, readConfig } from "./infra/config.ts";
import { resolveModel } from "./infra/llm/model.ts";
import { createWriters } from "./infra/llm/writers.ts";
import { defaultWorkspace } from "./pipeline/workspace.ts";
import type { GenerationEvent } from "./protocol.ts";
import { formatEventAsJson, formatEventForHuman } from "./protocol.ts";

const CLI_OPTIONS = {
  theme: { type: "string" },
  reference: { type: "string" },
  lookup: { type: "string" },
  text: { type: "string" },
  reflection: { type: "string" },
  translation: { type: "string" },
  background: { type: "string" },
  "background-dir": { type: "string" },
  soundtrack: { type: "string" },
  out: { type: "string" },
  seed: { type: "string" },
  short: { type: "string" },
  platform: { type: "string" },
  caption: { type: "string" },
  url: { type: "string" },
  "no-music": { type: "boolean" },
  json: { type: "boolean" },
} as const;

type CliValues = {
  readonly theme?: string | undefined;
  readonly reference?: string | undefined;
  readonly lookup?: string | undefined;
  readonly text?: string | undefined;
  readonly reflection?: string | undefined;
  readonly translation?: string | undefined;
  readonly background?: string | undefined;
  readonly "background-dir"?: string | undefined;
  readonly soundtrack?: string | undefined;
  readonly out?: string | undefined;
  readonly seed?: string | undefined;
  readonly short?: string | undefined;
  readonly platform?: string | undefined;
  readonly caption?: string | undefined;
  readonly url?: string | undefined;
  readonly "no-music"?: boolean | undefined;
  readonly json?: boolean | undefined;
};

type Source = { readonly verse: Verse; readonly translation: string | null };

const DEFAULT_THEME: Theme = "paz";

type Reporter = (event: GenerationEvent) => void;

const createReporter = (asJson: boolean): Reporter => {
  return (event) => {
    const line = asJson ? formatEventAsJson(event) : formatEventForHuman(event);
    const stream = event.kind === "failed" ? process.stderr : process.stdout;

    stream.write(line);
  };
};

const isTheme = (value: string): value is Theme =>
  THEMES.includes(value as Theme);

const isPlatform = (value: string): value is Platform =>
  PLATFORMS.includes(value as Platform);

const parseSeed = (value: string | undefined): number => {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : Date.now();
};

const parseTheme = (value: string | undefined): Result<Theme | null> => {
  if (value === undefined) {
    return succeed(null);
  }

  return isTheme(value)
    ? succeed(value)
    : fail(`Unknown theme "${value}". Use one of: ${THEMES.join(", ")}.`);
};

const resolveReflection = async (
  studio: Studio,
  values: CliValues,
  reference: string,
  text: string,
): Promise<Result<string>> =>
  values.reflection === undefined
    ? studio.writeReflection(reference, text)
    : succeed(values.reflection);

const resolveFreeText = async (
  studio: Studio,
  values: CliValues,
  theme: Theme,
): Promise<Result<Source>> => {
  const text = values.text;

  if (text === undefined) {
    return fail("--text needs the verse text.");
  }

  if (values.reference === undefined) {
    return fail("--text also needs --reference to label the short.");
  }

  const reflection = await resolveReflection(
    studio,
    values,
    values.reference,
    text,
  );

  if (!reflection.ok) {
    return reflection;
  }

  return succeed({
    verse: {
      reference: values.reference,
      text,
      reflection: reflection.value,
      theme,
    },
    translation: null,
  });
};

const resolveLookup = async (
  studio: Studio,
  values: CliValues,
  theme: Theme,
): Promise<Result<Source>> => {
  const reference = values.lookup;

  if (reference === undefined) {
    return fail("--lookup needs a reference.");
  }

  const translation = values.translation ?? studio.config.bibleTranslation;
  const passage = await studio.lookup(reference, translation);

  if (!passage.ok) {
    return passage;
  }

  const reflection = await resolveReflection(
    studio,
    values,
    passage.value.reference,
    passage.value.text,
  );

  if (!reflection.ok) {
    return reflection;
  }

  return succeed({
    verse: {
      reference: passage.value.reference,
      text: passage.value.text,
      reflection: reflection.value,
      theme,
    },
    translation: passage.value.translation,
  });
};

const resolveCurated = async (
  studio: Studio,
  values: CliValues,
  theme: Theme | null,
  seed: number,
): Promise<Result<Source>> => {
  const verses = await studio.curatedVerses();

  if (!verses.ok) {
    return verses;
  }

  const verse = selectVerse(
    verses.value,
    { theme, reference: values.reference ?? null },
    seed,
  );

  return verse.ok ? succeed({ verse: verse.value, translation: null }) : verse;
};

const writeCredits = async (
  studio: Studio,
  id: string,
  outputPath: string,
): Promise<void> => {
  const entry = studio.library.find(id);

  if (!entry.ok || entry.value === null) {
    return;
  }

  const { short } = entry.value;
  const lines = [
    short.reference,
    "",
    `Background: ${short.backgroundCredit ?? "—"}`,
    ...(short.soundtrackCredit === null
      ? []
      : [`Soundtrack: ${short.soundtrackCredit}`]),
    ...(short.translation === null
      ? []
      : [`Translation: ${short.translation}`]),
    "Narration: Microsoft Edge TTS",
  ];

  await writeFile(creditsPathFor(outputPath), `${lines.join("\n")}\n`, "utf8");
};

const runGenerate = async (
  studio: Studio,
  values: CliValues,
  report: Reporter,
): Promise<Result<string>> => {
  const theme = parseTheme(values.theme);

  if (!theme.ok) {
    return theme;
  }

  const seed = parseSeed(values.seed);
  const fallbackTheme = theme.value ?? DEFAULT_THEME;

  const source =
    values.text !== undefined
      ? await resolveFreeText(studio, values, fallbackTheme)
      : values.lookup !== undefined
        ? await resolveLookup(studio, values, fallbackTheme)
        : await resolveCurated(studio, values, theme.value, seed);

  if (!source.ok) {
    return source;
  }

  const generated = await studio.generate(
    {
      verse: source.value.verse,
      translation: source.value.translation,
      music: values["no-music"] !== true,
      localBackground: values.background ?? null,
      backgroundDirectory:
        values["background-dir"] ?? studio.config.backgroundDirectory,
      localSoundtrack: values.soundtrack ?? null,
      seed,
      outputPath: values.out ?? null,
    },
    report,
  );

  if (!generated.ok) {
    return generated;
  }

  await writeCredits(studio, generated.value.id, generated.value.outputPath);

  return succeed(generated.value.outputPath);
};

const runLibrary = (studio: Studio, values: CliValues): Result<string> => {
  const entries = studio.library.list();

  if (!entries.ok) {
    return entries;
  }

  if (values.json === true) {
    return succeed(JSON.stringify(entries.value));
  }

  if (entries.value.length === 0) {
    return succeed("The library is empty.");
  }

  return succeed(
    entries.value
      .map(
        (entry) =>
          `${entry.short.id.padEnd(24)} ${entry.short.createdAt.slice(0, 10)}  ${describePublications(entry)}`,
      )
      .join("\n"),
  );
};

const requirePlatform = (values: CliValues): Result<Platform> => {
  const platform = values.platform;

  if (platform === undefined || !isPlatform(platform)) {
    return fail(`Use --platform with one of: ${PLATFORMS.join(", ")}.`);
  }

  return succeed(platform);
};

const runCaption = async (
  studio: Studio,
  values: CliValues,
): Promise<Result<string>> => {
  const platform = requirePlatform(values);

  if (!platform.ok) {
    return platform;
  }

  if (values.short === undefined) {
    return fail("Use --short with the id of a video in the library.");
  }

  const entry = studio.library.find(values.short);

  if (!entry.ok) {
    return entry;
  }

  if (entry.value === null) {
    return fail(`No "${values.short}" in the library.`);
  }

  if (values.caption !== undefined) {
    const hashtags = [...values.caption.matchAll(/#([\p{L}\p{N}_]+)/gu)].map(
      (match) => match[1] ?? "",
    );
    const stored = studio.library.setPublication(values.short, platform.value, {
      caption: values.caption,
      hashtags,
    });

    return stored.ok ? succeed(values.caption) : stored;
  }

  const draft = await studio.writeCaption({
    platform: platform.value,
    reference: entry.value.short.reference,
    verseText: entry.value.short.verseText,
    reflection: entry.value.short.reflection,
  });

  if (!draft.ok) {
    return draft;
  }

  const caption = renderCaption(draft.value);
  const stored = studio.library.setPublication(values.short, platform.value, {
    caption,
    hashtags: draft.value.hashtags,
  });

  return stored.ok ? succeed(caption) : stored;
};

const runPublish = (studio: Studio, values: CliValues): Result<string> => {
  const platform = requirePlatform(values);

  if (!platform.ok) {
    return platform;
  }

  if (values.short === undefined) {
    return fail("Use --short with the id of a video in the library.");
  }

  const stored = studio.library.setPublication(values.short, platform.value, {
    status: "published",
    url: values.url ?? null,
  });

  return stored.ok
    ? succeed(`${values.short} marked as published on ${platform.value}.`)
    : stored;
};

loadEnvironmentFile();

const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  options: CLI_OPTIONS,
  allowPositionals: true,
});

const command = positionals[0] ?? "gen";
const report = createReporter(values.json === true);
const config = readConfig(process.env);
const model = resolveModel(config.llm);
const studio = createStudio(config, defaultWorkspace(), {
  writers: model.ok ? succeed(createWriters(model.value)) : model,
});

if (!studio.ok) {
  report({ kind: "failed", message: studio.error });
  process.exit(1);
}

const outcome: Result<string> =
  command === "gen"
    ? await runGenerate(studio.value, values, report)
    : command === "library"
      ? runLibrary(studio.value, values)
      : command === "caption"
        ? await runCaption(studio.value, values)
        : command === "publish"
          ? runPublish(studio.value, values)
          : fail(
              `Unknown command "${command}". Use gen, library, caption or publish.`,
            );

studio.value.close();

if (!outcome.ok) {
  report({ kind: "failed", message: outcome.error });
  process.exitCode = 1;
} else if (command === "gen") {
  report({ kind: "done", outputPath: outcome.value });
} else {
  process.stdout.write(`${outcome.value}\n`);
}
