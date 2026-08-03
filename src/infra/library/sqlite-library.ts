import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  LibraryEntry,
  Platform,
  Publication,
  PublicationStatus,
  ShortRecord,
} from "../../core/library/records.ts";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";

export type PublicationPatch = {
  readonly status?: PublicationStatus;
  readonly caption?: string | null;
  readonly hashtags?: readonly string[];
  readonly url?: string | null;
};

export type Library = {
  readonly save: (short: ShortRecord) => Result<ShortRecord>;
  readonly list: () => Result<readonly LibraryEntry[]>;
  readonly find: (id: string) => Result<LibraryEntry | null>;
  readonly setPublication: (
    id: string,
    platform: Platform,
    patch: PublicationPatch,
  ) => Result<Publication>;
  readonly close: () => void;
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS shorts (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL,
  verse_text TEXT NOT NULL,
  reflection TEXT NOT NULL,
  translation TEXT,
  theme TEXT,
  output_path TEXT NOT NULL,
  duration_ms INTEGER,
  background_credit TEXT,
  soundtrack_credit TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS publications (
  short_id TEXT NOT NULL REFERENCES shorts(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  status TEXT NOT NULL,
  caption TEXT,
  hashtags TEXT NOT NULL DEFAULT '[]',
  url TEXT,
  published_at TEXT,
  PRIMARY KEY (short_id, platform)
);
`;

type ShortRow = {
  id: string;
  reference: string;
  verse_text: string;
  reflection: string;
  translation: string | null;
  theme: string | null;
  output_path: string;
  duration_ms: number | null;
  background_credit: string | null;
  soundtrack_credit: string | null;
  created_at: string;
};

type PublicationRow = {
  short_id: string;
  platform: string;
  status: string;
  caption: string | null;
  hashtags: string;
  url: string | null;
  published_at: string | null;
};

const toShort = (row: ShortRow): ShortRecord => ({
  id: row.id,
  reference: row.reference,
  verseText: row.verse_text,
  reflection: row.reflection,
  translation: row.translation,
  theme: row.theme,
  outputPath: row.output_path,
  durationMs: row.duration_ms,
  backgroundCredit: row.background_credit,
  soundtrackCredit: row.soundtrack_credit,
  createdAt: row.created_at,
});

const parseHashtags = (raw: string): string[] => {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};

const toPublication = (row: PublicationRow): Publication => ({
  shortId: row.short_id,
  platform: row.platform as Platform,
  status: row.status as PublicationStatus,
  caption: row.caption,
  hashtags: parseHashtags(row.hashtags),
  url: row.url,
  publishedAt: row.published_at,
});

export const openLibrary = (databasePath: string): Result<Library> => {
  let database: DatabaseSync;

  try {
    mkdirSync(dirname(databasePath), { recursive: true });
    database = new DatabaseSync(databasePath);
    database.exec("PRAGMA foreign_keys = ON;");
    database.exec(SCHEMA);
    database.exec(
      "UPDATE publications SET status = 'draft' WHERE status = 'rascunho';" +
        "UPDATE publications SET status = 'published' WHERE status = 'publicado';",
    );
  } catch (error) {
    return fail(
      `Could not open the library at ${databasePath}: ${describeError(error)}`,
    );
  }

  const readEntry = (id: string): LibraryEntry | null => {
    const row = database
      .prepare("SELECT * FROM shorts WHERE id = ?")
      .get(id) as ShortRow | undefined;

    if (row === undefined) {
      return null;
    }

    const publications = database
      .prepare(
        "SELECT * FROM publications WHERE short_id = ? ORDER BY platform",
      )
      .all(id) as PublicationRow[];

    return {
      short: toShort(row),
      publications: publications.map(toPublication),
    };
  };

  return succeed({
    save: (short) => {
      try {
        database
          .prepare(
            `INSERT INTO shorts (id, reference, verse_text, reflection, translation, theme,
                                 output_path, duration_ms, background_credit, soundtrack_credit, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               reference = excluded.reference,
               verse_text = excluded.verse_text,
               reflection = excluded.reflection,
               translation = excluded.translation,
               theme = excluded.theme,
               output_path = excluded.output_path,
               duration_ms = excluded.duration_ms,
               background_credit = excluded.background_credit,
               soundtrack_credit = excluded.soundtrack_credit,
               created_at = excluded.created_at`,
          )
          .run(
            short.id,
            short.reference,
            short.verseText,
            short.reflection,
            short.translation,
            short.theme,
            short.outputPath,
            short.durationMs,
            short.backgroundCredit,
            short.soundtrackCredit,
            short.createdAt,
          );

        return succeed(short);
      } catch (error) {
        return fail(`Could not save the short: ${describeError(error)}`);
      }
    },

    list: () => {
      try {
        const rows = database
          .prepare("SELECT * FROM shorts ORDER BY created_at DESC")
          .all() as ShortRow[];
        const publications = database
          .prepare("SELECT * FROM publications")
          .all() as PublicationRow[];

        return succeed(
          rows.map((row) => ({
            short: toShort(row),
            publications: publications
              .filter((item) => item.short_id === row.id)
              .map(toPublication),
          })),
        );
      } catch (error) {
        return fail(`Could not read the library: ${describeError(error)}`);
      }
    },

    find: (id) => {
      try {
        return succeed(readEntry(id));
      } catch (error) {
        return fail(`Could not read ${id}: ${describeError(error)}`);
      }
    },

    setPublication: (id, platform, patch) => {
      try {
        const existing = database
          .prepare(
            "SELECT * FROM publications WHERE short_id = ? AND platform = ?",
          )
          .get(id, platform) as PublicationRow | undefined;

        const current: Publication =
          existing === undefined
            ? {
                shortId: id,
                platform,
                status: "draft",
                caption: null,
                hashtags: [],
                url: null,
                publishedAt: null,
              }
            : toPublication(existing);

        const status = patch.status ?? current.status;
        const merged: Publication = {
          shortId: id,
          platform,
          status,
          caption:
            patch.caption === undefined ? current.caption : patch.caption,
          hashtags: [...(patch.hashtags ?? current.hashtags)],
          url: patch.url === undefined ? current.url : patch.url,
          publishedAt:
            status === "published"
              ? (current.publishedAt ?? new Date().toISOString())
              : null,
        };

        database
          .prepare(
            `INSERT INTO publications (short_id, platform, status, caption, hashtags, url, published_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(short_id, platform) DO UPDATE SET
               status = excluded.status,
               caption = excluded.caption,
               hashtags = excluded.hashtags,
               url = excluded.url,
               published_at = excluded.published_at`,
          )
          .run(
            merged.shortId,
            merged.platform,
            merged.status,
            merged.caption,
            JSON.stringify(merged.hashtags),
            merged.url,
            merged.publishedAt,
          );

        return succeed(merged);
      } catch (error) {
        return fail(
          `Could not update the publication: ${describeError(error)}`,
        );
      }
    },

    close: () => database.close(),
  });
};
