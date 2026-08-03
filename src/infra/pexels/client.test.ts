import { describe, expect, it } from "vitest";
import { selectPortraitFile } from "./client.ts";

const file = (width: number, height: number, fileType = "video/mp4") => ({
  link: `https://example.com/${width}x${height}.mp4`,
  width,
  height,
  file_type: fileType,
});

describe("selectPortraitFile", () => {
  it("prefers the smallest file that still covers 1080x1920", () => {
    const chosen = selectPortraitFile([file(1440, 2560), file(1080, 1920)]);

    expect(chosen?.height).toBe(1920);
  });

  it("accepts exactly 1920 pixels of height", () => {
    expect(selectPortraitFile([file(1080, 1920)])?.height).toBe(1920);
  });

  it("falls back to the tallest file when none covers 1920", () => {
    const chosen = selectPortraitFile([file(360, 640), file(540, 960)]);

    expect(chosen?.height).toBe(960);
  });

  it("discards landscape files", () => {
    expect(selectPortraitFile([file(1920, 1080)])).toBeNull();
  });

  it("discards formats other than mp4", () => {
    expect(
      selectPortraitFile([file(1080, 1920, "video/quicktime")]),
    ).toBeNull();
  });

  it("returns null with no files", () => {
    expect(selectPortraitFile([])).toBeNull();
  });
});
