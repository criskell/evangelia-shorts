import { setTimeout as delay } from "node:timers/promises";
import type { Result } from "../../domain/result.ts";
import { fail } from "../../domain/result.ts";
import type { SpeechSynthesizer, SpeechTake } from "./synthesizer.ts";

const MAXIMUM_ATTEMPTS = 3;
const BACKOFF_MS = 700;

export const withRetry = (
  synthesize: SpeechSynthesizer,
  attempts: number = MAXIMUM_ATTEMPTS,
): SpeechSynthesizer => {
  return async (request) => {
    let lastFailure: Result<SpeechTake> = fail("No synthesis attempt ran.");

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      const outcome = await synthesize(request);

      if (outcome.ok) {
        return outcome;
      }

      lastFailure = outcome;

      if (attempt < attempts) {
        await delay(BACKOFF_MS * attempt);
      }
    }

    return lastFailure;
  };
};
