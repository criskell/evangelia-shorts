import { z } from "zod";

export const CLI_FLAGS = {
  theme: "--theme",
  reference: "--reference",
  lookup: "--lookup",
  text: "--text",
  reflection: "--reflection",
  translation: "--translation",
  background: "--background",
  backgroundCredit: "--background-credit",
  backgroundDirectory: "--background-dir",
  soundtrack: "--soundtrack",
  noMusic: "--no-music",
  seed: "--seed",
  out: "--out",
  json: "--json",
} as const;

const generationEventSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("verse"), reference: z.string() }),
  z.object({ kind: z.literal("soundtrack"), credit: z.string() }),
  z.object({ kind: z.literal("warning"), message: z.string() }),
  z.object({ kind: z.literal("progress"), ratio: z.number() }),
  z.object({ kind: z.literal("done"), outputPath: z.string() }),
  z.object({ kind: z.literal("failed"), message: z.string() }),
]);

export type GenerationEvent = Readonly<z.infer<typeof generationEventSchema>>;

const PERCENT = 100;
const CREDIT_PREVIEW_LENGTH = 88;

const shorten = (credit: string): string =>
  credit.length <= CREDIT_PREVIEW_LENGTH
    ? credit
    : `${credit.slice(0, CREDIT_PREVIEW_LENGTH)}…`;

export const formatEventForHuman = (event: GenerationEvent): string => {
  switch (event.kind) {
    case "verse":
      return `  verse: ${event.reference}\n`;
    case "soundtrack":
      return `  soundtrack: ${shorten(event.credit)}\n`;
    case "warning":
      return `  ⚠ ${event.message}\n`;
    case "progress":
      return `  rendering ${Math.round(event.ratio * PERCENT)}%\n`;
    case "done":
      return `\n✔ short written to ${event.outputPath}\n`;
    case "failed":
      return `\n✖ ${event.message}\n`;
  }
};

export const formatEventAsJson = (event: GenerationEvent): string =>
  `${JSON.stringify(event)}\n`;

export const parseEventLine = (line: string): GenerationEvent | null => {
  const trimmed = line.trim();

  if (!trimmed.startsWith("{")) {
    return null;
  }

  try {
    const parsed = generationEventSchema.safeParse(JSON.parse(trimmed));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};
