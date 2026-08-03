import type { Verse } from "./verse.ts";

export type NarrationScript = {
  readonly verseLine: string;
  readonly reflectionLine: string;
};

type ParsedReference = {
  readonly book: string;
  readonly chapter: string;
  readonly firstVerse: string | null;
  readonly lastVerse: string | null;
};

const REFERENCE_PATTERN = /^(.+?)\s+(\d+)(?:\s*:\s*(\d+)(?:\s*-\s*(\d+))?)?$/;

const ORDINAL_BOOK_PREFIXES: Record<string, string> = {
  "1": "Primeira",
  "2": "Segunda",
  "3": "Terceira",
};

const parseReference = (reference: string): ParsedReference | null => {
  const match = REFERENCE_PATTERN.exec(reference.trim());

  if (match === null) {
    return null;
  }

  const [, book, chapter, firstVerse, lastVerse] = match;

  if (book === undefined || chapter === undefined) {
    return null;
  }

  return {
    book,
    chapter,
    firstVerse: firstVerse ?? null,
    lastVerse: lastVerse ?? null,
  };
};

const toSpokenBook = (book: string): string => {
  const [leadingNumber, ...rest] = book.split(/\s+/);
  const prefix =
    leadingNumber === undefined
      ? undefined
      : ORDINAL_BOOK_PREFIXES[leadingNumber];

  if (prefix === undefined || rest.length === 0) {
    return book;
  }

  return [prefix, ...rest].join(" ");
};

const toSpokenVerseRange = (parsed: ParsedReference): string | null => {
  if (parsed.firstVerse === null) {
    return null;
  }

  return parsed.lastVerse === null
    ? `versículo ${parsed.firstVerse}`
    : `versículos ${parsed.firstVerse} a ${parsed.lastVerse}`;
};

export const toSpokenReference = (reference: string): string => {
  const parsed = parseReference(reference);

  if (parsed === null) {
    return reference;
  }

  const verses = toSpokenVerseRange(parsed);
  const chapter = `${toSpokenBook(parsed.book)}, capítulo ${parsed.chapter}`;

  return verses === null ? chapter : `${chapter}, ${verses}`;
};

const withFinalPeriod = (sentence: string): string =>
  /[.!?…]$/.test(sentence.trim()) ? sentence.trim() : `${sentence.trim()}.`;

export const buildNarrationScript = (verse: Verse): NarrationScript => ({
  verseLine: `${withFinalPeriod(verse.text)} ${toSpokenReference(verse.reference)}.`,
  reflectionLine: withFinalPeriod(verse.reflection),
});
