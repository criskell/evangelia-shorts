export type EnvVarSpec = {
  readonly key: string;
  readonly hint: string;
  readonly withoutIt: string;
  readonly secret: boolean;
  readonly fallback: string;
};

export const ENV_VARS: readonly EnvVarSpec[] = [
  {
    key: "PEXELS_API_KEY",
    hint: "Pexels key for the nature backgrounds",
    withoutIt: "Without it, pass --background or fill in BACKGROUND_DIR.",
    secret: true,
    fallback: "",
  },
  {
    key: "BACKGROUND_DIR",
    hint: "Folder holding your own background clips",
    withoutIt: "Without it, the background comes from Pexels or --background.",
    secret: false,
    fallback: "",
  },
  {
    key: "LLM_PROVIDER",
    hint: "Language model provider",
    withoutIt: "Without it, anthropic is used.",
    secret: false,
    fallback: "anthropic",
  },
  {
    key: "LLM_MODEL",
    hint: "Model used for captions and reflections",
    withoutIt: "Without it, claude-opus-5 is used.",
    secret: false,
    fallback: "claude-opus-5",
  },
  {
    key: "LLM_API_KEY",
    hint: "Key for the provider above — with anthropic, your Anthropic key",
    withoutIt:
      "ANTHROPIC_API_KEY is accepted too. Without either, write the reflection with --reflection and skip caption.",
    secret: true,
    fallback: "",
  },
  {
    key: "BIBLE_TRANSLATION",
    hint: "Translation used when looking a verse up",
    withoutIt: "Without it, almeida is used.",
    secret: false,
    fallback: "almeida",
  },
  {
    key: "SPEECH_PROVIDER",
    hint: "edge or elevenlabs",
    withoutIt: "Without it, Edge is used — free and keyless.",
    secret: false,
    fallback: "edge",
  },
  {
    key: "EDGE_VOICE",
    hint: "Edge voice: Antonio, Francisca or ThalitaMultilingual",
    withoutIt: "Without it, the Antonio voice is used.",
    secret: false,
    fallback: "pt-BR-AntonioNeural",
  },
  {
    key: "EDGE_RATE",
    hint: "Speaking rate, such as -8%",
    withoutIt: "Without it, -8% is used.",
    secret: false,
    fallback: "-8%",
  },
  {
    key: "EDGE_PITCH",
    hint: "Speaking pitch, such as -2Hz",
    withoutIt: "Without it, -2Hz is used.",
    secret: false,
    fallback: "-2Hz",
  },
  {
    key: "ELEVENLABS_API_KEY",
    hint: "ElevenLabs key",
    withoutIt: "Only matters when SPEECH_PROVIDER is elevenlabs.",
    secret: true,
    fallback: "",
  },
  {
    key: "ELEVENLABS_VOICE_ID",
    hint: "ElevenLabs voice",
    withoutIt: "Only matters when SPEECH_PROVIDER is elevenlabs.",
    secret: false,
    fallback: "",
  },
  {
    key: "RENDER_CONCURRENCY",
    hint: "How many cores the render uses",
    withoutIt: "Without it, 6 cores are used.",
    secret: false,
    fallback: "6",
  },
];

const VISIBLE_TAIL = 4;

export const maskSecret = (value: string): string =>
  value.length <= VISIBLE_TAIL
    ? "•".repeat(value.length)
    : `${"•".repeat(8)}${value.slice(-VISIBLE_TAIL)}`;

export const displayValue = (spec: EnvVarSpec, value: string): string => {
  if (value === "") {
    return spec.fallback === "" ? "—" : `${spec.fallback} (default)`;
  }

  return spec.secret ? maskSecret(value) : value;
};
