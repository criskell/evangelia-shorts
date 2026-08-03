import { describe, expect, it } from "vitest";
import { applyEnvPatch, parseEnvLines } from "./env-file.ts";

describe("parseEnvLines", () => {
  it("reads plain assignments", () => {
    const values = parseEnvLines(["A=1", "B=two"]);

    expect(values.get("A")).toBe("1");
    expect(values.get("B")).toBe("two");
  });

  it("ignores comments and blank lines", () => {
    const values = parseEnvLines(["# comment", "", "A=1"]);

    expect([...values.keys()]).toEqual(["A"]);
  });

  it("strips surrounding quotes", () => {
    const values = parseEnvLines(['A="with space"', "B='single'"]);

    expect(values.get("A")).toBe("with space");
    expect(values.get("B")).toBe("single");
  });

  it("keeps an empty value as empty", () => {
    expect(parseEnvLines(["A="]).get("A")).toBe("");
  });
});

describe("applyEnvPatch", () => {
  it("replaces a value in place, keeping the surrounding lines", () => {
    const lines = ["# key", "A=1", "", "B=2"];
    const patched = applyEnvPatch(lines, new Map([["A", "9"]]));

    expect(patched).toEqual(["# key", "A=9", "", "B=2"]);
  });

  it("appends a key that is not there yet", () => {
    const patched = applyEnvPatch(["A=1"], new Map([["B", "2"]]));

    expect(patched).toEqual(["A=1", "", "B=2"]);
  });

  it("does not add a blank line when the file already ends with one", () => {
    const patched = applyEnvPatch(["A=1", ""], new Map([["B", "2"]]));

    expect(patched).toEqual(["A=1", "", "B=2"]);
  });

  it("quotes a value that would otherwise break parsing", () => {
    const patched = applyEnvPatch(["A=1"], new Map([["A", "with space"]]));

    expect(patched).toEqual(['A="with space"']);
  });

  it("round-trips through the parser", () => {
    const patched = applyEnvPatch(
      ["# top", "A=1"],
      new Map([
        ["A", "new value"],
        ["C", "three"],
      ]),
    );

    const values = parseEnvLines(patched);

    expect(values.get("A")).toBe("new value");
    expect(values.get("C")).toBe("three");
  });

  it("leaves the file alone for an empty patch", () => {
    const lines = ["A=1", "# note"];

    expect(applyEnvPatch(lines, new Map())).toEqual(lines);
  });
});
