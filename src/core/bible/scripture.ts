import { resolveBookName } from "./books.ts";

export type BibleBook = {
  readonly id: string;
  readonly name: string;
};

export type BibleTranslation = {
  readonly id: string;
  readonly name: string;
  readonly license: string;
};

export type PassageQuery = {
  readonly book: string;
  readonly chapter: number;
  readonly firstVerse: number | null;
  readonly lastVerse: number | null;
};

export type Passage = {
  readonly reference: string;
  readonly text: string;
  readonly translation: string;
};

const DASHES = /[‐-―]/g;
const REFERENCE_PATTERN =
  /^\s*(.*?[^\s\d])\s*(\d+)\s*(?::\s*(\d+)(?:\s*-\s*(\d+))?)?\s*$/;

const normalize = (reference: string): string =>
  reference
    .replace(DASHES, "-")
    .replace(/(\d)\s*[.,;]\s*(\d)/g, "$1:$2")
    .trim();

export const parsePassageQuery = (reference: string): PassageQuery | null => {
  const match = REFERENCE_PATTERN.exec(normalize(reference));

  if (match === null) {
    return null;
  }

  const [, rawBook, chapter, firstVerse, lastVerse] = match;

  if (rawBook === undefined || chapter === undefined) {
    return null;
  }

  const book = resolveBookName(rawBook);

  if (book === null) {
    return null;
  }

  return {
    book,
    chapter: Number(chapter),
    firstVerse: firstVerse === undefined ? null : Number(firstVerse),
    lastVerse: lastVerse === undefined ? null : Number(lastVerse),
  };
};

export const formatReference = (query: PassageQuery): string => {
  if (query.firstVerse === null) {
    return `${query.book} ${query.chapter}`;
  }

  return query.lastVerse === null
    ? `${query.book} ${query.chapter}:${query.firstVerse}`
    : `${query.book} ${query.chapter}:${query.firstVerse}-${query.lastVerse}`;
};

const withoutAccents = (value: string): string =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "");

export const matchesBook = (book: BibleBook, term: string): boolean => {
  const needle = withoutAccents(term.trim().toLowerCase());

  if (needle === "") {
    return true;
  }

  return (
    withoutAccents(book.name.toLowerCase()).includes(needle) ||
    book.id.toLowerCase().includes(needle)
  );
};
