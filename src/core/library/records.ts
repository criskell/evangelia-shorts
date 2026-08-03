import { z } from "zod";

export const PLATFORMS = ["instagram", "youtube", "tiktok"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PUBLICATION_STATUSES = ["draft", "published"] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const shortRecordSchema = z.object({
  id: z.string().min(1),
  reference: z.string().min(1),
  verseText: z.string().min(1),
  reflection: z.string().min(1),
  translation: z.string().nullable(),
  theme: z.string().nullable(),
  outputPath: z.string().min(1),
  durationMs: z.number().nonnegative().nullable(),
  backgroundCredit: z.string().nullable(),
  soundtrackCredit: z.string().nullable(),
  createdAt: z.string().min(1),
});

export type ShortRecord = Readonly<z.infer<typeof shortRecordSchema>>;

export const publicationSchema = z.object({
  shortId: z.string().min(1),
  platform: z.enum(PLATFORMS),
  status: z.enum(PUBLICATION_STATUSES),
  caption: z.string().nullable(),
  hashtags: z.array(z.string()),
  url: z.string().nullable(),
  publishedAt: z.string().nullable(),
});

export type Publication = Readonly<z.infer<typeof publicationSchema>>;

export type LibraryEntry = {
  readonly short: ShortRecord;
  readonly publications: readonly Publication[];
};

export const publicationFor = (
  entry: LibraryEntry,
  platform: Platform,
): Publication | null =>
  entry.publications.find((item) => item.platform === platform) ?? null;

export const publishedPlatforms = (entry: LibraryEntry): readonly Platform[] =>
  entry.publications
    .filter((item) => item.status === "published")
    .map((item) => item.platform);

export const describePublications = (entry: LibraryEntry): string => {
  const published = publishedPlatforms(entry);

  if (published.length === 0) {
    return "unpublished";
  }

  return published.join(", ");
};
