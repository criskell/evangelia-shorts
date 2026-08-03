import { describe, expect, it } from "vitest";
import {
  PLATFORM_SPECS,
  buildCaptionPrompt,
  cleanHashtags,
  fitsPlatform,
  normalizeHashtag,
  renderCaption,
} from "./prompt.ts";

describe("normalizeHashtag", () => {
  it("strips the hash, accents, case and spacing", () => {
    expect(normalizeHashtag("#Fé Em Deus")).toBe("feemdeus");
  });

  it("empties a tag with nothing usable left", () => {
    expect(normalizeHashtag("###")).toBe("");
    expect(normalizeHashtag("   ")).toBe("");
  });
});

describe("cleanHashtags", () => {
  const spec = PLATFORM_SPECS.tiktok;

  it("drops duplicates that only differ by accent or case", () => {
    expect(cleanHashtags(["Fé", "fe", "#FE"], spec)).toEqual(["fe"]);
  });

  it("caps the list at the platform count", () => {
    const many = Array.from({ length: 20 }, (_, index) => `tag${index}`);

    expect(cleanHashtags(many, spec)).toHaveLength(spec.hashtagCount);
  });

  it("discards empty tags instead of keeping blanks", () => {
    expect(cleanHashtags(["", "  ", "#", "paz"], spec)).toEqual(["paz"]);
  });
});

describe("fitsPlatform", () => {
  const draft = { title: null, caption: "uma legenda", hashtags: ["paz"] };

  it("accepts a caption within the limit", () => {
    expect(fitsPlatform(draft, PLATFORM_SPECS.instagram)).toBe(true);
  });

  it("rejects a caption longer than the platform allows", () => {
    const long = { ...draft, caption: "x".repeat(400) };

    expect(fitsPlatform(long, PLATFORM_SPECS.tiktok)).toBe(false);
  });

  it("rejects an empty caption", () => {
    expect(
      fitsPlatform({ ...draft, caption: "  " }, PLATFORM_SPECS.tiktok),
    ).toBe(false);
  });

  it("requires a title only where the platform uses one", () => {
    expect(fitsPlatform(draft, PLATFORM_SPECS.youtube)).toBe(false);
    expect(
      fitsPlatform({ ...draft, title: "Um título" }, PLATFORM_SPECS.youtube),
    ).toBe(true);
  });
});

describe("buildCaptionPrompt", () => {
  const request = {
    platform: "youtube" as const,
    reference: "Salmos 23:1",
    verseText: "O SENHOR é o meu pastor",
    reflection: "Uma reflexão",
  };

  it("carries the verse, the reflection and the platform limits", () => {
    const prompt = buildCaptionPrompt(request);

    expect(prompt).toContain("Salmos 23:1");
    expect(prompt).toContain("O SENHOR é o meu pastor");
    expect(prompt).toContain("Uma reflexão");
    expect(prompt).toContain(String(PLATFORM_SPECS.youtube.maxCaptionLength));
  });

  it("asks for a title only on the platform that uses one", () => {
    expect(buildCaptionPrompt(request)).toContain("título");
    expect(buildCaptionPrompt({ ...request, platform: "instagram" })).toContain(
      "não usa título",
    );
  });
});

describe("renderCaption", () => {
  it("puts the title first and the hashtags last", () => {
    const rendered = renderCaption({
      title: "Título",
      caption: "Corpo",
      hashtags: ["fe", "paz"],
    });

    expect(rendered).toBe("Título\n\nCorpo\n\n#fe #paz");
  });

  it("omits the title block when there is none", () => {
    expect(
      renderCaption({ title: null, caption: "Corpo", hashtags: ["fe"] }),
    ).toBe("Corpo\n\n#fe");
  });
});
