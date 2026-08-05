import { describe, expect, it } from "vitest";
import {
  envelopeOpacity,
  moteField,
  oscillate,
  revealDelayFrames,
} from "./motion.ts";

describe("revealDelayFrames", () => {
  const window = { count: 5, windowFrames: 60, strideFrames: 3 };

  it("starts the first word immediately", () => {
    expect(revealDelayFrames(0, window)).toBe(0);
  });

  it("keeps the preferred stride while the line is short", () => {
    expect(revealDelayFrames(2, window)).toBe(6);
  });

  it("compresses the stride so a long line still fits the window", () => {
    const long = { count: 41, windowFrames: 60, strideFrames: 3 };
    expect(revealDelayFrames(40, long)).toBe(60);
  });

  it("does not stagger a single word", () => {
    expect(revealDelayFrames(0, { ...window, count: 1 })).toBe(0);
  });
});

describe("envelopeOpacity", () => {
  const envelope = { totalFrames: 300, fadeInFrames: 20, fadeOutFrames: 30 };

  it("opens from black", () => {
    expect(envelopeOpacity({ ...envelope, frame: 0 })).toBe(0);
    expect(envelopeOpacity({ ...envelope, frame: 10 })).toBe(0.5);
  });

  it("stays fully open in the middle", () => {
    expect(envelopeOpacity({ ...envelope, frame: 150 })).toBe(1);
  });

  it("closes on the last frame", () => {
    expect(envelopeOpacity({ ...envelope, frame: 300 })).toBe(0);
  });

  it("never leaves the zero to one range", () => {
    expect(envelopeOpacity({ ...envelope, frame: 400 })).toBe(0);
    expect(envelopeOpacity({ ...envelope, frame: -10 })).toBe(0);
  });

  it("treats a zero length fade as already open", () => {
    const instant = { totalFrames: 90, fadeInFrames: 0, fadeOutFrames: 0 };
    expect(envelopeOpacity({ ...instant, frame: 0 })).toBe(1);
  });
});

describe("oscillate", () => {
  const oscillation = { fps: 30, periodSeconds: 4, from: 0, to: 10 };

  it("starts at the middle of the range", () => {
    expect(oscillate({ ...oscillation, frame: 0 })).toBeCloseTo(5);
  });

  it("reaches the top a quarter period later", () => {
    expect(oscillate({ ...oscillation, frame: 30 })).toBeCloseTo(10);
  });

  it("comes back to where it started after a full period", () => {
    expect(oscillate({ ...oscillation, frame: 120 })).toBeCloseTo(5);
  });

  it("stays inside the range", () => {
    const samples = Array.from({ length: 200 }, (_unused, frame) =>
      oscillate({ ...oscillation, frame }),
    );

    expect(Math.min(...samples)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...samples)).toBeLessThanOrEqual(10);
  });
});

describe("moteField", () => {
  it("returns the requested amount", () => {
    expect(moteField(24, 7)).toHaveLength(24);
  });

  it("is stable for the same seed", () => {
    expect(moteField(8, 42)).toEqual(moteField(8, 42));
  });

  it("differs between seeds", () => {
    expect(moteField(8, 42)).not.toEqual(moteField(8, 43));
  });

  it("places every mote inside the frame", () => {
    for (const mote of moteField(64, 3)) {
      expect(mote.xRatio).toBeGreaterThanOrEqual(0);
      expect(mote.xRatio).toBeLessThanOrEqual(1);
      expect(mote.yRatio).toBeGreaterThanOrEqual(0);
      expect(mote.yRatio).toBeLessThanOrEqual(1);
      expect(mote.opacity).toBeGreaterThan(0);
      expect(mote.periodSeconds).toBeGreaterThan(0);
    }
  });

  it("has no motes to place for a zero count", () => {
    expect(moteField(0, 1)).toEqual([]);
  });
});
