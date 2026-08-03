import { describe, expect, it } from "vitest";
import { buildNarrationScript, toSpokenReference } from "./narration.ts";
import type { Verse } from "./verse.ts";

describe("toSpokenReference", () => {
  it("expands chapter and verse", () => {
    expect(toSpokenReference("Lamentações 3:26")).toBe(
      "Lamentações, capítulo 3, versículo 26",
    );
  });

  it("reads numbered books as ordinals", () => {
    expect(toSpokenReference("1 Coríntios 13:4")).toBe(
      "Primeira Coríntios, capítulo 13, versículo 4",
    );
  });

  it("expands verse ranges", () => {
    expect(toSpokenReference("2 Timóteo 1:6-7")).toBe(
      "Segunda Timóteo, capítulo 1, versículos 6 a 7",
    );
  });

  it("returns the reference untouched when the format is unknown", () => {
    expect(toSpokenReference("Salmos")).toBe("Salmos");
  });
});

describe("buildNarrationScript", () => {
  const verse: Verse = {
    reference: "Salmos 23:1",
    text: "O SENHOR é o meu pastor, nada me faltará",
    reflection: "Ele guia sem abandonar",
    theme: "paz",
  };

  it("closes the verse with a period and appends the spoken reference", () => {
    expect(buildNarrationScript(verse).verseLine).toBe(
      "O SENHOR é o meu pastor, nada me faltará. Salmos, capítulo 23, versículo 1.",
    );
  });

  it("closes the reflection with a final period", () => {
    expect(buildNarrationScript(verse).reflectionLine).toBe(
      "Ele guia sem abandonar.",
    );
  });

  it("does not duplicate existing punctuation", () => {
    const alreadyPunctuated = { ...verse, reflection: "Descansa nele!" };

    expect(buildNarrationScript(alreadyPunctuated).reflectionLine).toBe(
      "Descansa nele!",
    );
  });
});
