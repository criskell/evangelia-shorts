import { z } from "zod";
import { DEFAULT_EDGE_OPTIONS } from "./speech/edge.ts";
import { DEFAULT_ELEVENLABS_MODEL } from "./speech/elevenlabs.ts";

export const SPEECH_PROVIDERS = ["edge", "elevenlabs"] as const;
export type SpeechProvider = (typeof SPEECH_PROVIDERS)[number];

export type SpeechConfig = {
  readonly provider: SpeechProvider;
  readonly edgeVoice: string;
  readonly edgeRate: string;
  readonly edgePitch: string;
  readonly elevenLabsApiKey: string | null;
  readonly elevenLabsVoiceId: string | null;
  readonly elevenLabsModelId: string;
};

export type LlmConfig = {
  readonly provider: "anthropic";
  readonly model: string;
  readonly apiKey: string | null;
};

export type AppConfig = {
  readonly pexelsApiKey: string | null;
  readonly llm: LlmConfig;
  readonly bibleTranslation: string;
  readonly backgroundDirectory: string | null;
  readonly speech: SpeechConfig;
  readonly renderConcurrency: number;
};

const DEFAULT_RENDER_CONCURRENCY = 6;

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value === undefined || value === "" ? null : value));

const environmentSchema = z.object({
  PEXELS_API_KEY: optionalText,
  LLM_PROVIDER: z.enum(["anthropic"]).default("anthropic"),
  LLM_MODEL: z.string().trim().default("claude-opus-5"),
  LLM_API_KEY: optionalText,
  ANTHROPIC_API_KEY: optionalText,
  BIBLE_TRANSLATION: z.string().trim().default("almeida"),
  BACKGROUND_DIR: optionalText,
  SPEECH_PROVIDER: z.enum(SPEECH_PROVIDERS).default("edge"),
  EDGE_VOICE: z.string().default(DEFAULT_EDGE_OPTIONS.voice),
  EDGE_RATE: z.string().default(DEFAULT_EDGE_OPTIONS.rate),
  EDGE_PITCH: z.string().default(DEFAULT_EDGE_OPTIONS.pitch),
  ELEVENLABS_API_KEY: optionalText,
  ELEVENLABS_VOICE_ID: optionalText,
  ELEVENLABS_MODEL_ID: z.string().default(DEFAULT_ELEVENLABS_MODEL),
  RENDER_CONCURRENCY: z.coerce
    .number()
    .int()
    .positive()
    .default(DEFAULT_RENDER_CONCURRENCY),
});

export const loadEnvironmentFile = (): void => {
  try {
    process.loadEnvFile();
  } catch {
    return;
  }
};

export const readConfig = (environment: NodeJS.ProcessEnv): AppConfig => {
  const parsed = environmentSchema.parse(environment);

  return {
    pexelsApiKey: parsed.PEXELS_API_KEY,
    llm: {
      provider: parsed.LLM_PROVIDER,
      model: parsed.LLM_MODEL,
      apiKey: parsed.LLM_API_KEY ?? parsed.ANTHROPIC_API_KEY,
    },
    bibleTranslation: parsed.BIBLE_TRANSLATION,
    backgroundDirectory: parsed.BACKGROUND_DIR,
    renderConcurrency: parsed.RENDER_CONCURRENCY,
    speech: {
      provider: parsed.SPEECH_PROVIDER,
      edgeVoice: parsed.EDGE_VOICE,
      edgeRate: parsed.EDGE_RATE,
      edgePitch: parsed.EDGE_PITCH,
      elevenLabsApiKey: parsed.ELEVENLABS_API_KEY,
      elevenLabsVoiceId: parsed.ELEVENLABS_VOICE_ID,
      elevenLabsModelId: parsed.ELEVENLABS_MODEL_ID,
    },
  };
};
