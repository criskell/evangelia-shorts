import { z } from "zod";
import type { ShortTimeline } from "./video.ts";
import { buildTimeline } from "./video.ts";

const wordTimingSchema = z.object({
  text: z.string(),
  startMs: z.number().nonnegative(),
  endMs: z.number().nonnegative(),
});

const captionChunkSchema = z.object({
  words: z.array(wordTimingSchema).min(1),
  startMs: z.number().nonnegative(),
  endMs: z.number().nonnegative(),
});

const backgroundSchema = z.object({
  kind: z.enum(["video", "image"]),
  src: z.string().min(1),
  credit: z.string(),
  durationMs: z.number().positive().nullable(),
});

const narrationSegmentSchema = z.object({
  src: z.string().min(1),
  durationMs: z.number().positive(),
});

const soundtrackSchema = z.object({
  src: z.string().min(1),
  credit: z.string(),
  volume: z.number().min(0).max(1),
  offsetMs: z.number().nonnegative(),
});

export const shortInputSchema = z.object({
  verse: z.object({
    reference: z.string().min(1),
    text: z.string().min(1),
  }),
  background: backgroundSchema,
  verseNarration: narrationSegmentSchema,
  reflectionNarration: narrationSegmentSchema,
  captions: z.array(captionChunkSchema),
  soundtrack: soundtrackSchema.nullable(),
});

export type ShortInput = Readonly<z.infer<typeof shortInputSchema>>;
export type ShortBackground = Readonly<z.infer<typeof backgroundSchema>>;

export const timelineFor = (input: ShortInput): ShortTimeline =>
  buildTimeline({
    verseMs: input.verseNarration.durationMs,
    reflectionMs: input.reflectionNarration.durationMs,
  });
