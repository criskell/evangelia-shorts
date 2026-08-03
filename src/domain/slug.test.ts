import { describe, expect, it } from "vitest";
import { slugify } from "./slug.ts";

describe("slugify", () => {
  it("strips accents and punctuation from references", () => {
    expect(slugify("Lamentações 3:26")).toBe("lamentacoes-3-26");
  });

  it("keeps the leading number of ordinal books", () => {
    expect(slugify("1 Coríntios 13:4")).toBe("1-corintios-13-4");
  });

  it("leaves no dashes at the edges", () => {
    expect(slugify("  Josué 1:9  ")).toBe("josue-1-9");
  });

  it("returns an empty string when nothing survives", () => {
    expect(slugify("::")).toBe("");
  });
});
