import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import type { SpeechConfig, SpeechProvider } from "../config.ts";
import { createEdgeSynthesizer } from "./edge.ts";
import { createElevenLabsSynthesizer } from "./elevenlabs.ts";
import { withRetry } from "./retry.ts";
import type { SpeechSynthesizer } from "./synthesizer.ts";

export type {
  SpeechSynthesizer,
  SpeechRequest,
  SpeechTake,
} from "./synthesizer.ts";

type SynthesizerFactory = (config: SpeechConfig) => Result<SpeechSynthesizer>;

const buildEdge: SynthesizerFactory = (config) =>
  succeed(
    createEdgeSynthesizer({
      voice: config.edgeVoice,
      rate: config.edgeRate,
      pitch: config.edgePitch,
    }),
  );

const buildElevenLabs: SynthesizerFactory = (config) => {
  if (config.elevenLabsApiKey === null || config.elevenLabsVoiceId === null) {
    return fail(
      "SPEECH_PROVIDER=elevenlabs needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID.",
    );
  }

  return succeed(
    createElevenLabsSynthesizer({
      apiKey: config.elevenLabsApiKey,
      voiceId: config.elevenLabsVoiceId,
      modelId: config.elevenLabsModelId,
    }),
  );
};

const FACTORY_BY_PROVIDER: Record<SpeechProvider, SynthesizerFactory> = {
  edge: buildEdge,
  elevenlabs: buildElevenLabs,
};

export const createSynthesizer = (
  config: SpeechConfig,
): Result<SpeechSynthesizer> => {
  const built = FACTORY_BY_PROVIDER[config.provider](config);

  return built.ok ? succeed(withRetry(built.value)) : built;
};
