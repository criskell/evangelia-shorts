import { describe, expect, it } from "vitest";
import type { CaptionChunk, WordTiming } from "./caption.ts";
import {
  activeWordIndex,
  foldCharactersIntoWords,
  groupWordsIntoChunks,
  visibleChunkAt,
} from "./caption.ts";

const word = (text: string, startMs: number, endMs: number): WordTiming => ({
  text,
  startMs,
  endMs,
});

const textsOf = (chunks: readonly CaptionChunk[]): readonly string[][] =>
  chunks.map((chunk) => chunk.words.map((entry) => entry.text));

const LIMITS = {
  maxWords: 3,
  maxDurationMs: 1900,
  maxSilenceGapMs: 350,
};

describe("groupWordsIntoChunks", () => {
  it("returns an empty list when there are no words", () => {
    expect(groupWordsIntoChunks([], LIMITS)).toEqual([]);
  });

  it("breaks once the word limit is reached", () => {
    const words = [
      word("esperar", 0, 300),
      word("em", 300, 500),
      word("Deus", 500, 900),
      word("não", 900, 1200),
    ];

    expect(textsOf(groupWordsIntoChunks(words, LIMITS))).toEqual([
      ["esperar", "em", "Deus"],
      ["não"],
    ]);
  });

  it("breaks right after punctuation even below the word limit", () => {
    const words = [
      word("Ele", 0, 300),
      word("falha.", 300, 700),
      word("Confia", 700, 1100),
    ];

    expect(textsOf(groupWordsIntoChunks(words, LIMITS))).toEqual([
      ["Ele", "falha."],
      ["Confia"],
    ]);
  });

  it("breaks when silence separates two words", () => {
    const words = [word("descansa", 0, 400), word("hoje", 1200, 1600)];

    expect(textsOf(groupWordsIntoChunks(words, LIMITS))).toEqual([
      ["descansa"],
      ["hoje"],
    ]);
  });

  it("breaks when the chunk would last too long", () => {
    const words = [word("uma", 0, 900), word("palavra", 900, 2500)];

    expect(textsOf(groupWordsIntoChunks(words, LIMITS))).toEqual([
      ["uma"],
      ["palavra"],
    ]);
  });

  it("keeps a single word as a valid chunk", () => {
    expect(groupWordsIntoChunks([word("amém", 100, 800)], LIMITS)).toEqual([
      { words: [word("amém", 100, 800)], startMs: 100, endMs: 800 },
    ]);
  });
});

describe("visibleChunkAt", () => {
  const chunks: readonly CaptionChunk[] = [
    { words: [word("a", 0, 400)], startMs: 0, endMs: 400 },
    { words: [word("b", 1000, 1400)], startMs: 1000, endMs: 1400 },
  ];

  it("shows nothing before the first chunk", () => {
    expect(visibleChunkAt(chunks, -1, 900)).toBeNull();
  });

  it("holds the chunk through silence until the next one starts", () => {
    expect(visibleChunkAt(chunks, 700, 900)?.startMs).toBe(0);
  });

  it("switches exactly when the next chunk starts", () => {
    expect(visibleChunkAt(chunks, 1000, 900)?.startMs).toBe(1000);
  });

  it("disappears after the last chunk hold time", () => {
    expect(visibleChunkAt(chunks, 2299, 900)?.startMs).toBe(1000);
    expect(visibleChunkAt(chunks, 2300, 900)).toBeNull();
  });
});

describe("activeWordIndex", () => {
  const chunk: CaptionChunk = {
    words: [
      word("paz", 0, 300),
      word("de", 300, 450),
      word("Cristo", 450, 900),
    ],
    startMs: 0,
    endMs: 900,
  };

  it("highlights the first word before anything starts", () => {
    expect(activeWordIndex(chunk, -50)).toBe(0);
  });

  it("highlights the last word that already started", () => {
    expect(activeWordIndex(chunk, 460)).toBe(2);
  });
});

describe("foldCharactersIntoWords", () => {
  const character = (value: string, startMs: number) => ({
    character: value,
    startMs,
    endMs: startMs + 10,
  });

  it("groups characters separated by whitespace", () => {
    const characters = [
      character("f", 0),
      character("é", 10),
      character(" ", 20),
      character("é", 30),
    ];

    expect(foldCharactersIntoWords(characters)).toEqual([
      { text: "fé", startMs: 0, endMs: 20 },
      { text: "é", startMs: 30, endMs: 40 },
    ]);
  });

  it("ignores whitespace at both edges", () => {
    const characters = [
      character(" ", 0),
      character("a", 10),
      character(" ", 20),
    ];

    expect(foldCharactersIntoWords(characters)).toEqual([
      { text: "a", startMs: 10, endMs: 20 },
    ]);
  });

  it("returns an empty list with no characters", () => {
    expect(foldCharactersIntoWords([])).toEqual([]);
  });
});
