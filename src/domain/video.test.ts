import { describe, expect, it } from "vitest";
import {
  VIDEO_FORMAT,
  buildTimeline,
  framesToMs,
  msToFrames,
} from "./video.ts";

describe("msToFrames", () => {
  it("converts one second to the format frame rate", () => {
    expect(msToFrames(1000)).toBe(VIDEO_FORMAT.fps);
  });

  it("rounds fractional frames", () => {
    expect(msToFrames(16)).toBe(0);
    expect(msToFrames(17)).toBe(1);
  });

  it("is the inverse of framesToMs", () => {
    expect(framesToMs(msToFrames(2000))).toBe(2000);
  });
});

describe("buildTimeline", () => {
  const timeline = buildTimeline({ verseMs: 6000, reflectionMs: 12000 });

  it("leaves room before the verse comes in", () => {
    expect(timeline.verseAudioStartFrame).toBeGreaterThan(0);
  });

  it("starts the reflection only after the verse ends", () => {
    expect(timeline.reflectionAudioStartFrame).toBeGreaterThan(
      timeline.verseAudioStartFrame + msToFrames(6000),
    );
  });

  it("reserves a tail after the last spoken word", () => {
    expect(timeline.totalFrames).toBeGreaterThan(
      timeline.reflectionAudioStartFrame + msToFrames(12000),
    );
  });
});
