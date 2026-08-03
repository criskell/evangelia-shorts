import { describe, expect, it } from "vitest";
import type { Settings, SettingsContext } from "./settings.ts";
import {
  EDGE_VOICES,
  SETTING_FIELDS,
  cycleSettingAt,
  cycleSettingByKey,
  shortVoiceName,
} from "./settings.ts";

const base: Settings = {
  voice: "pt-BR-AntonioNeural",
  translation: "almeida",
  platform: "instagram",
  music: true,
  concurrency: 6,
  seed: null,
  useBackgroundDirectory: false,
};

const TRANSLATIONS = ["almeida", "kjv"];
const withFolder: SettingsContext = {
  backgroundDirectory: "/clipes",
  translations: TRANSLATIONS,
};
const withoutFolder: SettingsContext = {
  backgroundDirectory: null,
  translations: TRANSLATIONS,
};

const indexOf = (key: string): number =>
  SETTING_FIELDS.findIndex((field) => field.key === key);

const describeField = (
  key: string,
  settings: Settings,
  context: SettingsContext = withFolder,
): string => SETTING_FIELDS[indexOf(key)]?.describe(settings, context) ?? "";

describe("shortVoiceName", () => {
  it("drops the parts that do not tell the voices apart", () => {
    expect(shortVoiceName("pt-BR-FranciscaNeural")).toBe("Francisca");
  });
});

describe("cycleSettingByKey", () => {
  it("walks through every voice and comes back", () => {
    let settings = base;

    for (let step = 0; step < EDGE_VOICES.length; step += 1) {
      settings = cycleSettingByKey(settings, withFolder, "voice");
    }

    expect(settings.voice).toBe(base.voice);
  });

  it("offers only voices the Edge endpoint actually serves", () => {
    expect([...EDGE_VOICES]).toEqual([
      "pt-BR-AntonioNeural",
      "pt-BR-FranciscaNeural",
      "pt-BR-ThalitaMultilingualNeural",
    ]);
  });

  it("toggles the music", () => {
    const off = cycleSettingByKey(base, withFolder, "music");

    expect(off.music).toBe(false);
    expect(cycleSettingByKey(off, withFolder, "music").music).toBe(true);
  });

  it("ignores an unknown key instead of throwing", () => {
    expect(cycleSettingByKey(base, withFolder, "nao-existe")).toBe(base);
  });
});

describe("the background field", () => {
  it("switches between Pexels and the folder when one is configured", () => {
    const folder = cycleSettingByKey(base, withFolder, "background");

    expect(folder.useBackgroundDirectory).toBe(true);
    expect(describeField("background", folder)).toBe("folder");
  });

  it("stays on Pexels when no folder is configured", () => {
    const same = cycleSettingByKey(base, withoutFolder, "background");

    expect(same.useBackgroundDirectory).toBe(false);
    expect(describeField("background", same, withoutFolder)).toBe(
      "pexels (fixed)",
    );
  });
});

describe("cycleSettingAt", () => {
  it("cycles the field sitting at that row", () => {
    const cycled = cycleSettingAt(base, withFolder, indexOf("concurrency"));

    expect(cycled.concurrency).not.toBe(base.concurrency);
  });

  it("leaves the settings alone for a row that does not exist", () => {
    expect(cycleSettingAt(base, withFolder, 99)).toBe(base);
  });
});

describe("the seed field", () => {
  it("starts random and returns to random", () => {
    let settings = base;
    const seen: (number | null)[] = [];

    for (let step = 0; step < 4; step += 1) {
      settings = cycleSettingByKey(settings, withFolder, "seed");
      seen.push(settings.seed);
    }

    expect(seen).toEqual([1, 2, 3, null]);
    expect(describeField("seed", base)).toBe("random");
  });
});
