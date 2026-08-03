import { describe, expect, it } from "vitest";
import type { RunState } from "./run-state.ts";
import { IDLE, reduceRun } from "./run-state.ts";

const run = (
  ...actions: readonly Parameters<typeof reduceRun>[1][]
): RunState => actions.reduce(reduceRun, IDLE);

describe("reduceRun", () => {
  it("starts empty", () => {
    expect(IDLE).toEqual({ status: "idle", ratio: 0, entries: [] });
  });

  it("clears the previous run when a new one starts", () => {
    const state = run(
      { kind: "start" },
      { kind: "verse", reference: "Salmos 23:1" },
      { kind: "done", outputPath: "/out/a.mp4" },
      { kind: "start" },
    );

    expect(state).toEqual({ status: "running", ratio: 0, entries: [] });
  });

  it("tracks progress without logging a line for it", () => {
    const state = run({ kind: "start" }, { kind: "progress", ratio: 0.4 });

    expect(state.ratio).toBe(0.4);
    expect(state.entries).toEqual([]);
  });

  it("fills the bar when the render finishes", () => {
    const state = run(
      { kind: "start" },
      { kind: "progress", ratio: 0.9 },
      { kind: "done", outputPath: "/out/a.mp4" },
    );

    expect(state.status).toBe("done");
    expect(state.ratio).toBe(1);
  });

  it("keeps the bar where it stopped when it fails", () => {
    const state = run(
      { kind: "start" },
      { kind: "progress", ratio: 0.3 },
      { kind: "failed", message: "deu ruim" },
    );

    expect(state.status).toBe("failed");
    expect(state.ratio).toBe(0.3);
    expect(state.entries.at(-1)).toEqual({
      kind: "failed",
      text: "✖ deu ruim",
    });
  });

  it("keeps the kind on each entry so the UI can colour it", () => {
    const state = run(
      { kind: "start" },
      { kind: "warning", message: "sem trilha" },
    );

    expect(state.entries).toEqual([{ kind: "warning", text: "⚠ sem trilha" }]);
  });

  it("flattens a multi-line error into one entry", () => {
    const state = run(
      { kind: "start" },
      { kind: "failed", message: "Falha:\n    at file:///x.mjs:1\n    at y" },
    );

    expect(state.entries.at(-1)?.text).toBe("✖ Falha: at file:///x.mjs:1 at y");
  });

  it("truncates an entry too long to fit one line", () => {
    const state = run(
      { kind: "start" },
      { kind: "soundtrack", credit: "z".repeat(300) },
    );

    const text = state.entries.at(-1)?.text ?? "";

    expect(text.length).toBeLessThanOrEqual(97);
    expect(text.endsWith("…")).toBe(true);
  });

  it("keeps only the last entries", () => {
    const state = run(
      { kind: "start" },
      ...Array.from({ length: 12 }, (_, index) => ({
        kind: "verse" as const,
        reference: `v${index}`,
      })),
    );

    expect(state.entries).toHaveLength(8);
    expect(state.entries.at(-1)?.text).toBe("verse: v11");
  });
});
