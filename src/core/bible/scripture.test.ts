import { describe, expect, it } from "vitest";
import {
  formatReference,
  matchesBook,
  parsePassageQuery,
} from "./scripture.ts";

const parse = (reference: string) => parsePassageQuery(reference);

describe("parsePassageQuery", () => {
  it("reads a single verse", () => {
    expect(parse("João 3:16")).toEqual({
      book: "João",
      chapter: 3,
      firstVerse: 16,
      lastVerse: null,
    });
  });

  it("reads a verse range", () => {
    expect(parse("Romanos 11:33-36")).toEqual({
      book: "Romanos",
      chapter: 11,
      firstVerse: 33,
      lastVerse: 36,
    });
  });

  it("reads a whole chapter", () => {
    expect(parse("Romanos 11")).toEqual({
      book: "Romanos",
      chapter: 11,
      firstVerse: null,
      lastVerse: null,
    });
  });

  it("reads a book whose name starts with a number", () => {
    expect(parse("1 Coríntios 13:4")?.book).toBe("1 Coríntios");
  });

  it("accepts a dot or comma where Brazilians write one", () => {
    expect(parse("Romanos 11.33-36")).toEqual(parse("Romanos 11:33-36"));
    expect(parse("Romanos 11,33")).toEqual(parse("Romanos 11:33"));
  });

  it("accepts an en dash or em dash in the range", () => {
    expect(parse("Romanos 11:33–36")).toEqual(parse("Romanos 11:33-36"));
    expect(parse("Romanos 11:33—36")).toEqual(parse("Romanos 11:33-36"));
  });

  it("accepts a missing space between book and chapter", () => {
    expect(parse("Romanos11:33-36")).toEqual(parse("Romanos 11:33-36"));
  });

  it("accepts loose spacing anywhere", () => {
    expect(parse("  romanos  11 : 33 - 36  ")).toEqual(
      parse("Romanos 11:33-36"),
    );
  });

  it("ignores case and accents on the book", () => {
    expect(parse("ROMANOS 11:33")?.book).toBe("Romanos");
    expect(parse("gENESIS 1:1")?.book).toBe("Gênesis");
  });

  it("expands Portuguese abbreviations", () => {
    expect(parse("Rm 11:33")?.book).toBe("Romanos");
    expect(parse("sl 23:1")?.book).toBe("Salmos");
    expect(parse("1Co 13:4")?.book).toBe("1 Coríntios");
    expect(parse("Ap 21:4")?.book).toBe("Apocalipse");
  });

  it("accepts an abbreviation written with a trailing dot", () => {
    expect(parse("Rm. 11:33")?.book).toBe("Romanos");
  });

  it("keeps Jo and Jó apart, the way a Brazilian means them", () => {
    expect(parse("Jo 3:16")?.book).toBe("João");
    expect(parse("Jó 3:16")?.book).toBe("Jó");
  });

  it("rejects a book it does not know", () => {
    expect(parse("Abacaxi 1:1")).toBeNull();
  });

  it("rejects text without a chapter", () => {
    expect(parse("João")).toBeNull();
    expect(parse("")).toBeNull();
  });
});

describe("formatReference", () => {
  it("round-trips each shape", () => {
    for (const reference of [
      "João 3:16",
      "Romanos 11:33-36",
      "Romanos 11",
      "1 Coríntios 13:4",
    ]) {
      const query = parse(reference);

      expect(query && formatReference(query)).toBe(reference);
    }
  });

  it("normalizes a sloppy reference into the canonical form", () => {
    const query = parse("rm 11.33–36");

    expect(query && formatReference(query)).toBe("Romanos 11:33-36");
  });
});

describe("matchesBook", () => {
  const book = { id: "GEN", name: "Gênesis" };

  it("ignores accents and case", () => {
    expect(matchesBook(book, "genes")).toBe(true);
    expect(matchesBook(book, "GÊNE")).toBe(true);
  });

  it("matches the book id", () => {
    expect(matchesBook(book, "gen")).toBe(true);
  });

  it("matches everything on an empty term", () => {
    expect(matchesBook(book, "   ")).toBe(true);
  });

  it("rejects an unrelated term", () => {
    expect(matchesBook(book, "salmos")).toBe(false);
  });
});
