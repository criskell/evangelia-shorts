import { describe, expect, it } from "vitest";
import { selectUsableTracks } from "./openverse.ts";

const track = (overrides: Record<string, unknown> = {}) => ({
  url: "https://example.com/track.mp3",
  title: "Calm",
  creator: "Someone",
  license: "cc0",
  filetype: "mp3",
  duration: 60_000,
  attribution: null,
  mature: false,
  ...overrides,
});

describe("selectUsableTracks", () => {
  it("keeps CC0 and CC-BY tracks", () => {
    const tracks = selectUsableTracks([
      track({ license: "cc0" }),
      track({ license: "by" }),
    ]);

    expect(tracks).toHaveLength(2);
  });

  it("discards licenses that block publishing the short", () => {
    const tracks = selectUsableTracks([
      track({ license: "by-nc" }),
      track({ license: "by-nd" }),
      track({ license: "by-nc-nd" }),
      track({ license: "by-sa" }),
    ]);

    expect(tracks).toEqual([]);
  });

  it("discards sound effects too short to work as a bed", () => {
    expect(selectUsableTracks([track({ duration: 5_000 })])).toEqual([]);
  });

  it("discards hour-long tracks", () => {
    expect(selectUsableTracks([track({ duration: 4_300_000 })])).toEqual([]);
  });

  it("discards tracks with an unknown duration", () => {
    expect(selectUsableTracks([track({ duration: null })])).toEqual([]);
  });

  it("discards formats the browser cannot decode", () => {
    expect(selectUsableTracks([track({ filetype: "aiff" })])).toEqual([]);
  });

  it("discards tracks flagged as mature", () => {
    expect(selectUsableTracks([track({ mature: true })])).toEqual([]);
  });

  it("maps the jamendo mp32 filetype to a plain mp3 extension", () => {
    const [chosen] = selectUsableTracks([track({ filetype: "mp32" })]);

    expect(chosen?.extension).toBe(".mp3");
  });

  it("prefers the attribution string the API already formatted", () => {
    const [chosen] = selectUsableTracks([
      track({ attribution: '"Calm" by Someone is licensed under CC0 1.0.' }),
    ]);

    expect(chosen?.credit).toBe('"Calm" by Someone is licensed under CC0 1.0.');
  });

  it("builds a credit when the API omits the attribution", () => {
    const [chosen] = selectUsableTracks([track({ license: "by" })]);

    expect(chosen?.credit).toBe('"Calm" by Someone (CC BY)');
  });
});
