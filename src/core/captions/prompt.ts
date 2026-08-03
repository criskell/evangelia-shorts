import type { Platform } from "../library/records.ts";

export type PlatformSpec = {
  readonly platform: Platform;
  readonly label: string;
  readonly usesTitle: boolean;
  readonly maxCaptionLength: number;
  readonly hashtagCount: number;
  readonly guidance: string;
};

export type CaptionRequest = {
  readonly platform: Platform;
  readonly reference: string;
  readonly verseText: string;
  readonly reflection: string;
};

export type CaptionDraft = {
  readonly title: string | null;
  readonly caption: string;
  readonly hashtags: readonly string[];
};

export const PLATFORM_SPECS: Record<Platform, PlatformSpec> = {
  instagram: {
    platform: "instagram",
    label: "Instagram",
    usesTitle: false,
    maxCaptionLength: 2200,
    hashtagCount: 8,
    guidance:
      "Abertura curta que prenda nas duas primeiras linhas, porque o resto vem truncado. Tom pessoal e acolhedor, na segunda pessoa. Uma pergunta ou convite no fim para puxar comentário. Links não são clicáveis, então não cite nenhum.",
  },
  youtube: {
    platform: "youtube",
    label: "YouTube",
    usesTitle: true,
    maxCaptionLength: 1200,
    hashtagCount: 5,
    guidance:
      "Título de no máximo 90 caracteres, direto e pesquisável, sem clickbait. A descrição pode ser mais explicativa que no Instagram e é indexada pela busca, então repita as palavras que alguém digitaria para achar este versículo.",
  },
  tiktok: {
    platform: "tiktok",
    label: "TikTok",
    usesTitle: false,
    maxCaptionLength: 300,
    hashtagCount: 6,
    guidance:
      "Bem curto e coloquial. Uma frase de impacto só. Sem formalidade e sem parecer sermão.",
  },
};

export const captionSystemPrompt = (): string =>
  [
    "Você escreve legendas para um canal cristão brasileiro que publica shorts de versículos bíblicos.",
    "Escreva em português do Brasil, na voz de quem cuida de pessoas — nunca em tom de marketing, nunca prometendo prosperidade ou milagre.",
    "Não invente versículo, referência ou citação que não esteja no material fornecido.",
    "Nada de emoji em excesso: no máximo dois, e só se somarem.",
    "As hashtags vêm sem o caractere #, em minúsculas, sem acento e sem espaço.",
  ].join(" ");

export const buildCaptionPrompt = (request: CaptionRequest): string => {
  const spec = PLATFORM_SPECS[request.platform];

  return [
    `Plataforma: ${spec.label}.`,
    spec.guidance,
    "",
    `Versículo (${request.reference}): ${request.verseText}`,
    `Reflexão narrada no vídeo: ${request.reflection}`,
    "",
    `A legenda precisa ter no máximo ${spec.maxCaptionLength} caracteres.`,
    `Traga exatamente ${spec.hashtagCount} hashtags, misturando termos amplos e específicos do tema do versículo.`,
    spec.usesTitle
      ? "Traga também um título de no máximo 90 caracteres."
      : "Esta plataforma não usa título: devolva o título como nulo.",
  ].join("\n");
};

const HASHTAG_PATTERN = /^[a-z0-9]+$/;

export const normalizeHashtag = (raw: string): string =>
  raw
    .trim()
    .replace(/^#+/, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

export const cleanHashtags = (
  raw: readonly string[],
  spec: PlatformSpec,
): readonly string[] => {
  const seen = new Set<string>();

  for (const candidate of raw) {
    const tag = normalizeHashtag(candidate);

    if (tag !== "" && HASHTAG_PATTERN.test(tag)) {
      seen.add(tag);
    }
  }

  return [...seen].slice(0, spec.hashtagCount);
};

export const fitsPlatform = (
  draft: CaptionDraft,
  spec: PlatformSpec,
): boolean =>
  draft.caption.trim() !== "" &&
  draft.caption.length <= spec.maxCaptionLength &&
  (!spec.usesTitle || (draft.title ?? "").trim() !== "");

export const renderCaption = (draft: CaptionDraft): string => {
  const tags = draft.hashtags.map((tag) => `#${tag}`).join(" ");
  const head = draft.title === null ? "" : `${draft.title}\n\n`;

  return `${head}${draft.caption}\n\n${tags}`.trim();
};
