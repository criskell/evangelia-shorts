import type { WordTiming } from "../../domain/caption.ts";
import type { Result } from "../../domain/result.ts";

export type SpeechRequest = {
  readonly text: string;
  readonly outputPath: string;
};

export type SpeechTake = {
  readonly words: readonly WordTiming[];
};

export type SpeechSynthesizer = (
  request: SpeechRequest,
) => Promise<Result<SpeechTake>>;
