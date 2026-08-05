import { z } from "zod";

export const THEMES = [
  "esperanca",
  "medo",
  "ansiedade",
  "fe",
  "gratidao",
  "perdao",
  "forca",
  "paz",
  "amor",
  "proposito",
] as const;

export type Theme = (typeof THEMES)[number];

export const verseSchema = z.object({
  reference: z.string().min(1),
  text: z.string().min(1),
  reflection: z.string().min(1),
  theme: z.enum(THEMES),
});

export type Verse = Readonly<z.infer<typeof verseSchema>>;
