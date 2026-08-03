export type WordTiming = {
  readonly text: string;
  readonly startMs: number;
  readonly endMs: number;
};

export type CaptionChunk = {
  readonly words: readonly WordTiming[];
  readonly startMs: number;
  readonly endMs: number;
};

export type ChunkingLimits = {
  readonly maxWords: number;
  readonly maxDurationMs: number;
  readonly maxSilenceGapMs: number;
};

export const DEFAULT_CHUNKING_LIMITS: ChunkingLimits = {
  maxWords: 3,
  maxDurationMs: 1900,
  maxSilenceGapMs: 350,
};

const CLAUSE_END_PATTERN = /[.,!?…:;]$/;

const endsClause = (word: WordTiming): boolean =>
  CLAUSE_END_PATTERN.test(word.text);

const reachedWordLimit = (
  group: readonly WordTiming[],
  limits: ChunkingLimits,
): boolean => group.length >= limits.maxWords;

const wouldExceedDuration = (
  group: readonly WordTiming[],
  candidate: WordTiming,
  limits: ChunkingLimits,
): boolean => {
  const opening = group[0];
  return (
    opening !== undefined &&
    candidate.endMs - opening.startMs > limits.maxDurationMs
  );
};

const isSeparatedBySilence = (
  previous: WordTiming,
  candidate: WordTiming,
  limits: ChunkingLimits,
): boolean => candidate.startMs - previous.endMs > limits.maxSilenceGapMs;

const shouldStartNewGroup = (
  group: readonly WordTiming[],
  candidate: WordTiming,
  limits: ChunkingLimits,
): boolean => {
  const previous = group.at(-1);

  if (previous === undefined) {
    return false;
  }

  return (
    reachedWordLimit(group, limits) ||
    endsClause(previous) ||
    isSeparatedBySilence(previous, candidate, limits) ||
    wouldExceedDuration(group, candidate, limits)
  );
};

const toChunk = (words: readonly WordTiming[]): CaptionChunk | null => {
  const opening = words[0];
  const closing = words.at(-1);

  if (opening === undefined || closing === undefined) {
    return null;
  }

  return { words, startMs: opening.startMs, endMs: closing.endMs };
};

export const groupWordsIntoChunks = (
  words: readonly WordTiming[],
  limits: ChunkingLimits = DEFAULT_CHUNKING_LIMITS,
): readonly CaptionChunk[] => {
  const groups = words.reduce<readonly (readonly WordTiming[])[]>(
    (accumulated, word) => {
      const current = accumulated.at(-1);

      if (current === undefined || shouldStartNewGroup(current, word, limits)) {
        return [...accumulated, [word]];
      }

      return [...accumulated.slice(0, -1), [...current, word]];
    },
    [],
  );

  return groups
    .map(toChunk)
    .filter((chunk): chunk is CaptionChunk => chunk !== null);
};

export const totalDurationMs = (words: readonly WordTiming[]): number =>
  words.at(-1)?.endMs ?? 0;

export const visibleChunkAt = (
  chunks: readonly CaptionChunk[],
  atMs: number,
  holdMs: number,
): CaptionChunk | null => {
  const index = chunks.findLastIndex((chunk) => chunk.startMs <= atMs);
  const current = chunks[index];

  if (current === undefined) {
    return null;
  }

  const disappearsAtMs = chunks[index + 1]?.startMs ?? current.endMs + holdMs;
  return atMs < disappearsAtMs ? current : null;
};

export const activeWordIndex = (chunk: CaptionChunk, atMs: number): number =>
  Math.max(
    0,
    chunk.words.findLastIndex((word) => word.startMs <= atMs),
  );

export type CharacterTiming = {
  readonly character: string;
  readonly startMs: number;
  readonly endMs: number;
};

const isWhitespace = (character: string): boolean => /\s/.test(character);

const asWord = (characters: readonly CharacterTiming[]): WordTiming | null => {
  const opening = characters[0];
  const closing = characters.at(-1);

  if (opening === undefined || closing === undefined) {
    return null;
  }

  return {
    text: characters.map((entry) => entry.character).join(""),
    startMs: opening.startMs,
    endMs: closing.endMs,
  };
};

export const foldCharactersIntoWords = (
  characters: readonly CharacterTiming[],
): readonly WordTiming[] => {
  const groups = characters.reduce<readonly (readonly CharacterTiming[])[]>(
    (accumulated, entry) => {
      if (isWhitespace(entry.character)) {
        return accumulated.at(-1)?.length === 0
          ? accumulated
          : [...accumulated, []];
      }

      const current = accumulated.at(-1) ?? [];
      return [...accumulated.slice(0, -1), [...current, entry]];
    },
    [[]],
  );

  return groups.map(asWord).filter((word): word is WordTiming => word !== null);
};
