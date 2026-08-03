import { describe, expect, it } from "vitest";
import { mixVolumeFor, soundtrackOffsetMs } from "./audio-mix.ts";

describe("mixVolumeFor", () => {
  it("attenuates a track louder than the target", () => {
    expect(mixVolumeFor(-25)).toBeCloseTo(0.224, 2);
  });

  it("leaves a track already at the target untouched", () => {
    expect(mixVolumeFor(-38)).toBeCloseTo(1, 2);
  });

  it("never boosts past unity", () => {
    expect(mixVolumeFor(-70)).toBe(1);
  });

  it("clamps a track loud enough to need near-zero volume", () => {
    expect(mixVolumeFor(0)).toBe(0.02);
  });

  it("falls back when the measurement is not a number", () => {
    expect(mixVolumeFor(Number.NaN)).toBe(0.12);
    expect(mixVolumeFor(Number.NEGATIVE_INFINITY)).toBe(0.12);
  });

  it("gives quieter tracks more volume than louder ones", () => {
    expect(mixVolumeFor(-45)).toBeGreaterThan(mixVolumeFor(-30));
  });
});

describe("soundtrackOffsetMs", () => {
  it("skips a fifth of the track", () => {
    expect(soundtrackOffsetMs(100_000)).toBe(20_000);
  });

  it("caps the skip so long tracks still start reasonably early", () => {
    expect(soundtrackOffsetMs(600_000)).toBe(45_000);
  });

  it("keeps the offset inside a short track", () => {
    expect(soundtrackOffsetMs(30_000)).toBeLessThan(30_000);
  });
});
