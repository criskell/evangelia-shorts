import { APICallError, generateObject } from "ai";
import type { LanguageModel } from "ai";
import { z } from "zod";
import type { CaptionDraft } from "../../core/captions/prompt.ts";
import {
  PLATFORM_SPECS,
  buildCaptionPrompt,
  captionSystemPrompt,
  cleanHashtags,
  fitsPlatform,
} from "../../core/captions/prompt.ts";
import type { Writers } from "../../core/llm/ports.ts";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";

const MAX_OUTPUT_TOKENS = 16000;

const captionShape = z.object({
  title: z
    .string()
    .nullable()
    .describe("Título do vídeo, ou nulo quando a plataforma não usa título"),
  caption: z.string().describe("Texto da legenda, sem hashtags"),
  hashtags: z.array(z.string()).describe("Hashtags sem o caractere #"),
});

const reflectionShape = z.object({
  reflection: z.string().describe("A reflexão falada, em português"),
});

const REFLECTION_SYSTEM = [
  "Você escreve a reflexão falada de um short cristão brasileiro sobre um versículo.",
  "Três a quatro frases, em português do Brasil, na segunda pessoa, para ser lida em voz alta em cerca de quinze segundos.",
  "Tom de cuidado pastoral: nada de promessa de prosperidade, nada de culpa, nada de jargão religioso vazio.",
  "Abra explicando, em uma frase, o que acontece na própria passagem: quem fala, com quem e em que momento.",
  "Use apenas o contexto imediato do trecho, e só o que for certo. Não especule, não invente detalhe histórico nem cite outro versículo.",
  "Depois mostre o que isso significa para quem ouve hoje, sem forçar aplicação que o texto não sustenta.",
  "Sem saudação, sem despedida, sem citar a referência de novo.",
].join(" ");

const explain = (error: unknown): string => {
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 401 || error.statusCode === 403) {
      return "The model rejected the key. Check LLM_API_KEY in .env.";
    }

    if (error.statusCode === 429) {
      return "Model rate limit reached. Try again shortly.";
    }

    return `The model answered ${error.statusCode ?? "error"}: ${error.message}`;
  }

  return describeError(error);
};

export const createWriters = (model: LanguageModel): Writers => ({
  caption: async (request): Promise<Result<CaptionDraft>> => {
    const spec = PLATFORM_SPECS[request.platform];

    try {
      const { object } = await generateObject({
        model,
        schema: captionShape,
        system: captionSystemPrompt(),
        prompt: buildCaptionPrompt(request),
        maxOutputTokens: MAX_OUTPUT_TOKENS,
      });

      const draft: CaptionDraft = {
        title: spec.usesTitle ? object.title : null,
        caption: object.caption.trim(),
        hashtags: cleanHashtags(object.hashtags, spec),
      };

      if (!fitsPlatform(draft, spec)) {
        return fail(
          `The generated caption does not fit ${spec.label}. Try again.`,
        );
      }

      return succeed(draft);
    } catch (error) {
      return fail(`Caption generation failed: ${explain(error)}`);
    }
  },

  reflection: async (request): Promise<Result<string>> => {
    try {
      const { object } = await generateObject({
        model,
        schema: reflectionShape,
        system: REFLECTION_SYSTEM,
        prompt: `${request.reference}: ${request.verseText}`,
        maxOutputTokens: MAX_OUTPUT_TOKENS,
      });

      const reflection = object.reflection.trim();

      if (reflection === "") {
        return fail("The model returned an empty reflection.");
      }

      return succeed(reflection);
    } catch (error) {
      return fail(`Reflection generation failed: ${explain(error)}`);
    }
  },
});
