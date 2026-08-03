import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { access, mkdir } from "node:fs/promises";
import { extname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";

const CACHE_KEY_LENGTH = 16;
const DEFAULT_EXTENSION = ".mp4";

const cacheKeyFor = (url: string): string =>
  createHash("sha1").update(url).digest("hex").slice(0, CACHE_KEY_LENGTH);

const extensionFor = (url: string, fallback: string): string => {
  const extension = extname(new URL(url).pathname);
  return extension === "" ? fallback : extension;
};

const exists = async (path: string): Promise<boolean> => {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
};

export const downloadToCache = async (
  url: string,
  cacheDirectory: string,
  fallbackExtension: string = DEFAULT_EXTENSION,
): Promise<Result<string>> => {
  const fileName = `${cacheKeyFor(url)}${extensionFor(url, fallbackExtension)}`;
  const destination = join(cacheDirectory, fileName);

  if (await exists(destination)) {
    return succeed(fileName);
  }

  try {
    await mkdir(cacheDirectory, { recursive: true });
    const response = await fetch(url);

    if (!response.ok || response.body === null) {
      return fail(`Download failed (${response.status}) for ${url}`);
    }

    await pipeline(
      Readable.fromWeb(response.body as NodeReadableStream<Uint8Array>),
      createWriteStream(destination),
    );

    return succeed(fileName);
  } catch (error) {
    return fail(`Could not download ${url}: ${describeError(error)}`);
  }
};
