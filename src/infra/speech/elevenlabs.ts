import { writeFile } from "node:fs/promises";
import { z } from "zod";
import type { CharacterTiming } from "../../domain/caption.ts";
import { foldCharactersIntoWords } from "../../domain/caption.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";
import type { SpeechSynthesizer } from "./synthesizer.ts";

export type ElevenLabsOptions = {
  readonly apiKey: string;
  readonly voiceId: string;
  readonly modelId: string;
};

export const DEFAULT_ELEVENLABS_MODEL = "eleven_multilingual_v2";

const API_BASE_URL = "https://api.elevenlabs.io/v1/text-to-speech";
const MILLISECONDS_PER_SECOND = 1000;

const responseSchema = z.object({
  audio_base64: z.string().min(1),
  alignment: z.object({
    characters: z.array(z.string()),
    character_start_times_seconds: z.array(z.number()),
    character_end_times_seconds: z.array(z.number()),
  }),
});

type Alignment = z.infer<typeof responseSchema>["alignment"];

const toCharacterTimings = (alignment: Alignment): readonly CharacterTiming[] =>
  alignment.characters.flatMap((character, index) => {
    const startSeconds = alignment.character_start_times_seconds[index];
    const endSeconds = alignment.character_end_times_seconds[index];

    if (startSeconds === undefined || endSeconds === undefined) {
      return [];
    }

    return [
      {
        character,
        startMs: startSeconds * MILLISECONDS_PER_SECOND,
        endMs: endSeconds * MILLISECONDS_PER_SECOND,
      },
    ];
  });

export const createElevenLabsSynthesizer = (
  options: ElevenLabsOptions,
): SpeechSynthesizer => {
  return async (request) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/${options.voiceId}/with-timestamps`,
        {
          method: "POST",
          headers: {
            "xi-api-key": options.apiKey,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            text: request.text,
            model_id: options.modelId,
          }),
        },
      );

      if (!response.ok) {
        return fail(
          `ElevenLabs respondeu ${response.status}: ${await response.text()}`,
        );
      }

      const payload = responseSchema.parse(await response.json());
      await writeFile(
        request.outputPath,
        Buffer.from(payload.audio_base64, "base64"),
      );

      return succeed({
        words: foldCharactersIntoWords(toCharacterTimings(payload.alignment)),
      });
    } catch (error) {
      return fail(`ElevenLabs synthesis failed: ${describeError(error)}`);
    }
  };
};
