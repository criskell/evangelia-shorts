import { z } from "zod";
import type { LibraryEntry, Platform } from "../core/library/records.ts";
import {
  publicationSchema,
  shortRecordSchema,
} from "../core/library/records.ts";
import type { Result } from "../domain/result.ts";
import { fail, succeed } from "../domain/result.ts";
import type { Workspace } from "../pipeline/workspace.ts";
import { runCommand } from "./command.ts";

const entriesSchema = z.array(
  z.object({
    short: shortRecordSchema,
    publications: z.array(publicationSchema),
  }),
);

export const listLibrary = async (
  workspace: Workspace,
): Promise<Result<readonly LibraryEntry[]>> => {
  const output = await runCommand(workspace, ["library", "--json"]);

  if (!output.ok) {
    return output;
  }

  try {
    const parsed = entriesSchema.safeParse(JSON.parse(output.value));

    return parsed.success
      ? succeed(parsed.data)
      : fail("The library returned an unexpected shape.");
  } catch {
    return fail("The library returned invalid JSON.");
  }
};

export const writeCaptionFor = (
  workspace: Workspace,
  shortId: string,
  platform: Platform,
): Promise<Result<string>> =>
  runCommand(workspace, [
    "caption",
    "--short",
    shortId,
    "--platform",
    platform,
  ]);

export const markPublished = (
  workspace: Workspace,
  shortId: string,
  platform: Platform,
): Promise<Result<string>> =>
  runCommand(workspace, [
    "publish",
    "--short",
    shortId,
    "--platform",
    platform,
  ]);
