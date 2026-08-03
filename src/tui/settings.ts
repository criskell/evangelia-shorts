import type { Platform } from "../core/library/records.ts";
import { PLATFORMS } from "../core/library/records.ts";

export const EDGE_VOICES = [
  "pt-BR-AntonioNeural",
  "pt-BR-FranciscaNeural",
  "pt-BR-ThalitaMultilingualNeural",
] as const;

const CONCURRENCY_STEPS = [1, 2, 4, 6, 8] as const;
const SEED_STEPS = [null, 1, 2, 3] as const;

export type Settings = {
  readonly voice: string;
  readonly translation: string;
  readonly platform: Platform;
  readonly music: boolean;
  readonly concurrency: number;
  readonly seed: number | null;
  readonly useBackgroundDirectory: boolean;
};

export type SettingsContext = {
  readonly backgroundDirectory: string | null;
  readonly translations: readonly string[];
};

export type SettingField = {
  readonly key: string;
  readonly label: string;
  readonly describe: (settings: Settings, context: SettingsContext) => string;
  readonly cycle: (settings: Settings, context: SettingsContext) => Settings;
};

const next = <TValue>(values: readonly TValue[], current: TValue): TValue => {
  const index = values.indexOf(current);
  const candidate = values[(index + 1) % values.length];

  return candidate === undefined ? current : candidate;
};

export const shortVoiceName = (voice: string): string =>
  voice.replace(/^pt-BR-/, "").replace(/Neural$/, "");

export const SETTING_FIELDS: readonly SettingField[] = [
  {
    key: "voice",
    label: "voice",
    describe: (settings) => shortVoiceName(settings.voice),
    cycle: (settings) => ({
      ...settings,
      voice: next<string>(EDGE_VOICES, settings.voice),
    }),
  },
  {
    key: "music",
    label: "music",
    describe: (settings) => (settings.music ? "on" : "off"),
    cycle: (settings) => ({ ...settings, music: !settings.music }),
  },
  {
    key: "background",
    label: "background",
    describe: (settings, context) => {
      if (context.backgroundDirectory === null) {
        return "pexels (fixed)";
      }

      return settings.useBackgroundDirectory ? "folder" : "pexels";
    },
    cycle: (settings, context) =>
      context.backgroundDirectory === null
        ? settings
        : {
            ...settings,
            useBackgroundDirectory: !settings.useBackgroundDirectory,
          },
  },
  {
    key: "translation",
    label: "translation",
    describe: (settings) => settings.translation,
    cycle: (settings, context) =>
      context.translations.length === 0
        ? settings
        : {
            ...settings,
            translation: next<string>(
              context.translations,
              settings.translation,
            ),
          },
  },
  {
    key: "platform",
    label: "network",
    describe: (settings) => settings.platform,
    cycle: (settings) => ({
      ...settings,
      platform: next<Platform>(PLATFORMS, settings.platform),
    }),
  },
  {
    key: "concurrency",
    label: "cores",
    describe: (settings) => String(settings.concurrency),
    cycle: (settings) => ({
      ...settings,
      concurrency: next<number>(CONCURRENCY_STEPS, settings.concurrency),
    }),
  },
  {
    key: "seed",
    label: "seed",
    describe: (settings) =>
      settings.seed === null ? "random" : String(settings.seed),
    cycle: (settings) => ({
      ...settings,
      seed: next<number | null>(SEED_STEPS, settings.seed),
    }),
  },
];

export const cycleSettingAt = (
  settings: Settings,
  context: SettingsContext,
  index: number,
): Settings => SETTING_FIELDS[index]?.cycle(settings, context) ?? settings;

export const cycleSettingByKey = (
  settings: Settings,
  context: SettingsContext,
  key: string,
): Settings =>
  SETTING_FIELDS.find((field) => field.key === key)?.cycle(settings, context) ??
  settings;
