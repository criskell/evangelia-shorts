import { mkdir } from "node:fs/promises";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import type { Result } from "../domain/result.ts";
import { fail, succeed } from "../domain/result.ts";
import type { ShortInput } from "../domain/short.ts";
import { describeError } from "../infra/errors.ts";
import { SHORT_COMPOSITION_ID } from "../remotion/Root.tsx";
import type { Workspace } from "./workspace.ts";

export type RenderRequest = {
  readonly input: ShortInput;
  readonly outputPath: string;
  readonly workspace: Workspace;
  readonly concurrency: number;
  readonly onProgress: (ratio: number) => void;
};

const CONSTANT_RATE_FACTOR = 20;
const X264_PRESET = "medium";

export const renderShort = async (
  request: RenderRequest,
): Promise<Result<string>> => {
  try {
    await mkdir(request.workspace.outputDirectory, { recursive: true });

    const serveUrl = await bundle({
      entryPoint: request.workspace.remotionEntry,
      publicDir: request.workspace.publicDirectory,
    });

    const composition = await selectComposition({
      serveUrl,
      id: SHORT_COMPOSITION_ID,
      inputProps: request.input,
    });

    await renderMedia({
      composition,
      serveUrl,
      codec: "h264",
      crf: CONSTANT_RATE_FACTOR,
      x264Preset: X264_PRESET,
      concurrency: request.concurrency,
      outputLocation: request.outputPath,
      inputProps: request.input,
      onProgress: ({ progress }) => request.onProgress(progress),
    });

    return succeed(request.outputPath);
  } catch (error) {
    return fail(`Render failed: ${describeError(error)}`);
  }
};
