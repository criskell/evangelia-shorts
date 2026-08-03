import { describe, expect, it } from "vitest";
import type { GenerationEvent } from "./protocol.ts";
import {
  formatEventAsJson,
  formatEventForHuman,
  parseEventLine,
} from "./protocol.ts";

const roundTrip = (event: GenerationEvent): GenerationEvent | null =>
  parseEventLine(formatEventAsJson(event));

describe("formatEventForHuman", () => {
  it("prints one line per event", () => {
    expect(
      formatEventForHuman({ kind: "verse", reference: "Salmos 23:1" }),
    ).toBe("  verse: Salmos 23:1\n");
    expect(formatEventForHuman({ kind: "progress", ratio: 0.42 })).toBe(
      "  rendering 42%\n",
    );
    expect(
      formatEventForHuman({ kind: "done", outputPath: "/out/salmos.mp4" }),
    ).toBe("\n✔ short written to /out/salmos.mp4\n");
    expect(formatEventForHuman({ kind: "failed", message: "deu ruim" })).toBe(
      "\n✖ deu ruim\n",
    );
  });

  it("shortens a long credit so it fits one terminal line", () => {
    const credit = "x".repeat(200);
    const line = formatEventForHuman({ kind: "soundtrack", credit });

    expect(line).toContain("…");
    expect(line.length).toBeLessThan(credit.length);
  });
});

describe("parseEventLine", () => {
  it("round-trips every kind of event", () => {
    const events: readonly GenerationEvent[] = [
      { kind: "verse", reference: "Salmos 23:1" },
      { kind: "soundtrack", credit: '"Dunes" by Andrewkn' },
      { kind: "warning", message: "sem trilha" },
      { kind: "progress", ratio: 0.42 },
      { kind: "done", outputPath: "/out/salmos.mp4" },
      { kind: "failed", message: "deu ruim" },
    ];

    for (const event of events) {
      expect(roundTrip(event)).toEqual(event);
    }
  });

  it("keeps the full credit that the human line would have cut", () => {
    const credit = "y".repeat(200);

    expect(roundTrip({ kind: "soundtrack", credit })).toEqual({
      kind: "soundtrack",
      credit,
    });
  });

  it("does not confuse a warning about music with a track that was found", () => {
    const warning = roundTrip({ kind: "warning", message: "sem trilha: 503" });

    expect(warning?.kind).toBe("warning");
  });

  it("ignores everything that is not one of our events", () => {
    expect(parseEventLine("> evangelia-shorts-generator@0.1.0 gen")).toBeNull();
    expect(parseEventLine("Downloading Chrome Headless Shell")).toBeNull();
    expect(parseEventLine("")).toBeNull();
    expect(parseEventLine("{ isto nao e json }")).toBeNull();
    expect(parseEventLine('{"kind":"desconhecido"}')).toBeNull();
    expect(parseEventLine('{"kind":"progress"}')).toBeNull();
  });
});
