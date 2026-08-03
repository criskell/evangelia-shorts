import { describe, expect, it } from "vitest";
import { selectBackgroundFiles } from "./background-files.ts";

describe("selectBackgroundFiles", () => {
  it("keeps videos and images", () => {
    const files = selectBackgroundFiles([
      "mar.mp4",
      "floresta.mov",
      "ceu.jpg",
      "neve.webp",
    ]);

    expect(files).toHaveLength(4);
  });

  it("discards anything that is not media", () => {
    expect(
      selectBackgroundFiles(["notas.txt", ".DS_Store", "trilha.mp3", "clipe"]),
    ).toEqual([]);
  });

  it("ignores the case of the extension", () => {
    expect(selectBackgroundFiles(["MAR.MP4"])).toEqual(["MAR.MP4"]);
  });

  it("sorts so a seeded pick lands on the same file everywhere", () => {
    expect(selectBackgroundFiles(["c.mp4", "a.mp4", "b.mp4"])).toEqual([
      "a.mp4",
      "b.mp4",
      "c.mp4",
    ]);
  });

  it("returns nothing for an empty directory", () => {
    expect(selectBackgroundFiles([])).toEqual([]);
  });
});
