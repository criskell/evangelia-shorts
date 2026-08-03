import { describe, expect, it } from "vitest";
import { verseFontSize } from "./typography.ts";

const textOf = (length: number): string => "a".repeat(length);

describe("verseFontSize", () => {
  it("uses the largest size at the first breakpoint edge", () => {
    expect(verseFontSize(textOf(90))).toBe(78);
  });

  it("drops a size one character past the edge", () => {
    expect(verseFontSize(textOf(91))).toBe(66);
  });

  it("applies the smallest size above every breakpoint", () => {
    expect(verseFontSize(textOf(321))).toBe(42);
  });

  it("handles empty text", () => {
    expect(verseFontSize("")).toBe(78);
  });
});
