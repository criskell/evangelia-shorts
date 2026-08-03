import type { Result } from "../../domain/result.ts";
import type { CaptionDraft, CaptionRequest } from "../captions/prompt.ts";

export type ReflectionRequest = {
  readonly reference: string;
  readonly verseText: string;
};

export type CaptionWriter = (
  request: CaptionRequest,
) => Promise<Result<CaptionDraft>>;

export type ReflectionWriter = (
  request: ReflectionRequest,
) => Promise<Result<string>>;

export type Writers = {
  readonly caption: CaptionWriter;
  readonly reflection: ReflectionWriter;
};
