import { z } from "zod";
import type {
  BibleBook,
  BibleTranslation,
  PassageQuery,
  Passage,
} from "../../core/bible/scripture.ts";
import { formatReference } from "../../core/bible/scripture.ts";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";

export type BibleGateway = {
  readonly listTranslations: () => Promise<Result<readonly BibleTranslation[]>>;
  readonly listBooks: (
    translation: string,
  ) => Promise<Result<readonly BibleBook[]>>;
  readonly fetchPassage: (
    query: PassageQuery,
    translation: string,
  ) => Promise<Result<Passage>>;
};

const BASE_URL = "https://bible-api.com";
const PORTUGUESE_CODES = new Set(["por", "pt", "pt-br"]);

const translationSchema = z.object({
  identifier: z.string(),
  name: z.string(),
  language_code: z.string(),
  license: z.string(),
});

const translationsSchema = z.object({
  translations: z.array(translationSchema),
});

const booksSchema = z.object({
  books: z.array(z.object({ id: z.string(), name: z.string() })),
});

const passageSchema = z.object({
  reference: z.string(),
  text: z.string(),
  translation_name: z.string().nullish(),
});

const collapse = (text: string): string => text.replace(/\s+/g, " ").trim();

const readJson = async (url: string): Promise<Result<unknown>> => {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      return fail(`bible-api answered ${response.status} for ${url}.`);
    }

    return succeed(await response.json());
  } catch (error) {
    return fail(`Bible lookup failed: ${describeError(error)}`);
  }
};

export const createBibleApiGateway = (): BibleGateway => ({
  listTranslations: async () => {
    const payload = await readJson(`${BASE_URL}/data`);

    if (!payload.ok) {
      return payload;
    }

    const parsed = translationsSchema.safeParse(payload.value);

    if (!parsed.success) {
      return fail("bible-api returned an unexpected translation list.");
    }

    return succeed(
      parsed.data.translations
        .filter((entry) => PORTUGUESE_CODES.has(entry.language_code))
        .map((entry) => ({
          id: entry.identifier,
          name: entry.name,
          license: entry.license,
        })),
    );
  },

  listBooks: async (translation) => {
    const payload = await readJson(`${BASE_URL}/data/${translation}`);

    if (!payload.ok) {
      return payload;
    }

    const parsed = booksSchema.safeParse(payload.value);

    if (!parsed.success) {
      return fail(`bible-api did not list the books of "${translation}".`);
    }

    return succeed(parsed.data.books);
  },

  fetchPassage: async (query, translation) => {
    const reference = formatReference(query);
    const url = new URL(`${BASE_URL}/${encodeURIComponent(reference)}`);
    url.searchParams.set("translation", translation);

    const payload = await readJson(url.toString());

    if (!payload.ok) {
      return payload;
    }

    const parsed = passageSchema.safeParse(payload.value);

    if (!parsed.success || collapse(parsed.data.text) === "") {
      return fail(`No "${reference}" in ${translation}.`);
    }

    return succeed({
      reference: parsed.data.reference,
      text: collapse(parsed.data.text),
      translation: parsed.data.translation_name ?? translation,
    });
  },
});
