import type { Result } from "./result.ts";
import { fail, succeed } from "./result.ts";
import { pickBySeed } from "./selection.ts";
import type { Theme, Verse } from "./verse.ts";
import { hasReference, isFromTheme } from "./verse.ts";

export type VerseFilters = {
  readonly theme: Theme | null;
  readonly reference: string | null;
};

const describeFilters = (filters: VerseFilters): string =>
  [
    filters.theme === null ? null : `theme "${filters.theme}"`,
    filters.reference === null ? null : `reference "${filters.reference}"`,
  ]
    .filter((description) => description !== null)
    .join(" e ");

const applyFilters = (
  verses: readonly Verse[],
  filters: VerseFilters,
): readonly Verse[] => {
  const byTheme =
    filters.theme === null ? verses : verses.filter(isFromTheme(filters.theme));

  return filters.reference === null
    ? byTheme
    : byTheme.filter(hasReference(filters.reference));
};

export const selectVerse = (
  verses: readonly Verse[],
  filters: VerseFilters,
  seed: number,
): Result<Verse> => {
  const candidates = applyFilters(verses, filters);

  if (candidates.length === 0) {
    return fail(
      `No verse matches ${describeFilters(filters)}.`,
    );
  }

  return succeed(pickBySeed(candidates, seed));
};
