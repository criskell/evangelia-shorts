import { readFile } from "node:fs/promises";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import type { Verse } from "../../domain/verse.ts";
import { verseCollectionSchema } from "../../domain/verse.ts";
import { describeError } from "../errors.ts";

export const loadVerses = async (
  filePath: string,
): Promise<Result<readonly Verse[]>> => {
  try {
    const raw = await readFile(filePath, "utf8");
    return succeed(verseCollectionSchema.parse(JSON.parse(raw)));
  } catch (error) {
    return fail(`Could not read ${filePath}: ${describeError(error)}`);
  }
};
