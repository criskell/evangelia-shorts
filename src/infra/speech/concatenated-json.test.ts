import { describe, expect, it } from "vitest";
import { parseConcatenatedJson } from "./concatenated-json.ts";

describe("parseConcatenatedJson", () => {
  it("splits objects glued together without a delimiter", () => {
    expect(parseConcatenatedJson('{"a":1}{"a":2}')).toEqual([
      { a: 1 },
      { a: 2 },
    ]);
  });

  it("ignores braces that appear inside strings", () => {
    expect(parseConcatenatedJson('{"text":"}{"}')).toEqual([{ text: "}{" }]);
  });

  it("respects escaped quotes", () => {
    expect(parseConcatenatedJson('{"text":"diz \\"paz\\""}')).toEqual([
      { text: 'diz "paz"' },
    ]);
  });

  it("keeps nested objects whole", () => {
    expect(parseConcatenatedJson('{"a":{"b":1}}')).toEqual([{ a: { b: 1 } }]);
  });

  it("drops an unfinished object at the end of the stream", () => {
    expect(parseConcatenatedJson('{"a":1}{"b"')).toEqual([{ a: 1 }]);
  });

  it("returns an empty list for empty input", () => {
    expect(parseConcatenatedJson("")).toEqual([]);
  });
});
