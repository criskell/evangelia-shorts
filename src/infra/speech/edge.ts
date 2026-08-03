import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { z } from "zod";
import type { WordTiming } from "../../domain/caption.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";
import { parseConcatenatedJson } from "./concatenated-json.ts";
import type { SpeechSynthesizer } from "./synthesizer.ts";

export type EdgeSpeechOptions = {
  readonly voice: string;
  readonly rate: string;
  readonly pitch: string;
};

export const DEFAULT_EDGE_OPTIONS: EdgeSpeechOptions = {
  voice: "pt-BR-AntonioNeural",
  rate: "-8%",
  pitch: "-2Hz",
};

const TICKS_PER_MILLISECOND = 10_000;

const WORD_BOUNDARY_TYPE = "WordBoundary";

const metadataMessageSchema = z.object({
  Metadata: z.array(
    z.object({
      Type: z.string(),
      Data: z.object({
        Offset: z.number(),
        Duration: z.number(),
        text: z.object({ Text: z.string() }),
      }),
    }),
  ),
});

type MetadataEntry = z.infer<typeof metadataMessageSchema>["Metadata"][number];

const toWordTiming = (entry: MetadataEntry): WordTiming => ({
  text: entry.Data.text.Text,
  startMs: entry.Data.Offset / TICKS_PER_MILLISECOND,
  endMs: (entry.Data.Offset + entry.Data.Duration) / TICKS_PER_MILLISECOND,
});

const extractWordTimings = (rawMetadata: string): readonly WordTiming[] =>
  parseConcatenatedJson(rawMetadata)
    .map((message) => metadataMessageSchema.safeParse(message))
    .flatMap((parsed) => (parsed.success ? parsed.data.Metadata : []))
    .filter((entry) => entry.Type === WORD_BOUNDARY_TYPE)
    .map(toWordTiming);

export const createEdgeSynthesizer = (
  options: EdgeSpeechOptions = DEFAULT_EDGE_OPTIONS,
): SpeechSynthesizer => {
  return async (request) => {
    const tts = new MsEdgeTTS();

    try {
      await tts.setMetadata(
        options.voice,
        OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3,
        { wordBoundaryEnabled: true, sentenceBoundaryEnabled: false },
      );

      const { audioStream, metadataStream } = tts.toStream(request.text, {
        rate: options.rate,
        pitch: options.pitch,
      });

      const metadataChunks: string[] = [];
      metadataStream?.on("data", (chunk: Buffer) =>
        metadataChunks.push(chunk.toString("utf8")),
      );

      await pipeline(audioStream, createWriteStream(request.outputPath));

      return succeed({ words: extractWordTimings(metadataChunks.join("")) });
    } catch (error) {
      return fail(`edge-tts synthesis failed: ${describeError(error)}`);
    } finally {
      tts.close();
    }
  };
};
