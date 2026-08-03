import { describe, expect, it } from "vitest";
import { selectVerse } from "./verse-selection.ts";
import type { Verse } from "./verse.ts";

const verses: readonly Verse[] = [
  { reference: "Salmos 23:1", text: "a", reflection: "r", theme: "paz" },
  { reference: "Josué 1:9", text: "b", reflection: "r", theme: "forca" },
  { reference: "Isaías 40:31", text: "c", reflection: "r", theme: "forca" },
];

const NO_FILTERS = { theme: null, reference: null };

describe("selectVerse", () => {
  it("fails when the theme has no verses", () => {
    const result = selectVerse(verses, { theme: "amor", reference: null }, 0);

    expect(result.ok).toBe(false);
  });

  it("fails when the collection is empty", () => {
    expect(selectVerse([], NO_FILTERS, 0).ok).toBe(false);
  });

  it("filters by theme", () => {
    const result = selectVerse(verses, { theme: "paz", reference: null }, 7);

    expect(result.ok && result.value.reference).toBe("Salmos 23:1");
  });

  it("matches a reference regardless of casing", () => {
    const result = selectVerse(
      verses,
      { theme: null, reference: "josué 1:9" },
      0,
    );

    expect(result.ok && result.value.reference).toBe("Josué 1:9");
  });

  it("is deterministic for the same seed", () => {
    const first = selectVerse(verses, NO_FILTERS, 42);
    const second = selectVerse(verses, NO_FILTERS, 42);

    expect(first).toEqual(second);
  });
});
