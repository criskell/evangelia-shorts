import { createAnthropic } from "@ai-sdk/anthropic";
import type { LanguageModel } from "ai";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import type { LlmConfig } from "../config.ts";

export const LLM_PROVIDERS = ["anthropic"] as const;
export type LlmProvider = (typeof LLM_PROVIDERS)[number];

export const resolveModel = (config: LlmConfig): Result<LanguageModel> => {
  if (config.apiKey === null) {
    return fail(
      "Set LLM_API_KEY (or ANTHROPIC_API_KEY) in .env to use automatic writing.",
    );
  }

  switch (config.provider) {
    case "anthropic":
      return succeed(createAnthropic({ apiKey: config.apiKey })(config.model));
  }
};
