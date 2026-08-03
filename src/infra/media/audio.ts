import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";

const runCommand = promisify(execFile);

const MILLISECONDS_PER_SECOND = 1000;

const FFPROBE_ARGUMENTS = [
  "-v",
  "error",
  "-show_entries",
  "format=duration",
  "-of",
  "csv=p=0",
] as const;

const MEAN_VOLUME_PATTERN = /mean_volume:\s*(-?\d+(?:\.\d+)?) dB/;

const secondsOf = (milliseconds: number): string =>
  (milliseconds / MILLISECONDS_PER_SECOND).toFixed(3);

export const probeMeanVolumeDb = async (
  filePath: string,
  startMs: number,
  windowMs: number,
): Promise<Result<number>> => {
  try {
    const { stderr } = await runCommand("ffmpeg", [
      "-hide_banner",
      "-nostats",
      "-ss",
      secondsOf(startMs),
      "-t",
      secondsOf(windowMs),
      "-i",
      filePath,
      "-af",
      "volumedetect",
      "-f",
      "null",
      "-",
    ]);

    const measured = MEAN_VOLUME_PATTERN.exec(stderr)?.[1];

    if (measured === undefined) {
      return fail(`ffmpeg reported no mean volume for ${filePath}.`);
    }

    return succeed(Number.parseFloat(measured));
  } catch (error) {
    return fail(
      `Could not measure the volume of ${filePath}: ${describeError(error)}`,
    );
  }
};

export const probeDurationMs = async (
  filePath: string,
): Promise<Result<number>> => {
  try {
    const { stdout } = await runCommand("ffprobe", [
      ...FFPROBE_ARGUMENTS,
      filePath,
    ]);
    const seconds = Number.parseFloat(stdout.trim());

    if (!Number.isFinite(seconds) || seconds <= 0) {
      return fail(`ffprobe returned no valid duration for ${filePath}.`);
    }

    return succeed(seconds * MILLISECONDS_PER_SECOND);
  } catch (error) {
    return fail(
      `Could not measure ${filePath} with ffprobe: ${describeError(error)}`,
    );
  }
};
