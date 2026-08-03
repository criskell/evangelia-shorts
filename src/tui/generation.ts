import { spawn } from "node:child_process";
import { join } from "node:path";
import type { Workspace } from "../pipeline/workspace.ts";
import type { GenerationEvent } from "../protocol.ts";
import { CLI_FLAGS, parseEventLine } from "../protocol.ts";
import type { Settings } from "./settings.ts";

export type GenerationRequest = {
  readonly source: readonly string[];
  readonly settings: Settings;
  readonly backgroundDirectory: string | null;
};

export type GenerationHandle = {
  readonly cancel: () => void;
};

const NICE_LEVEL = "19";

const backgroundArguments = (request: GenerationRequest): readonly string[] =>
  request.settings.useBackgroundDirectory &&
  request.backgroundDirectory !== null
    ? [CLI_FLAGS.backgroundDirectory, request.backgroundDirectory]
    : [];

const argumentsFor = (request: GenerationRequest): readonly string[] => [
  CLI_FLAGS.json,
  ...request.source,
  ...(request.settings.music ? [] : [CLI_FLAGS.noMusic]),
  ...(request.settings.seed === null
    ? []
    : [CLI_FLAGS.seed, String(request.settings.seed)]),
  ...backgroundArguments(request),
];

const environmentFor = (request: GenerationRequest): NodeJS.ProcessEnv => ({
  ...process.env,
  EDGE_VOICE: request.settings.voice,
  RENDER_CONCURRENCY: String(request.settings.concurrency),
});

const lineReader = (
  onLine: (line: string) => void,
): ((chunk: string) => void) => {
  let pending = "";

  return (chunk) => {
    pending += chunk;
    const lines = pending.split("\n");
    pending = lines.pop() ?? "";

    for (const line of lines) {
      onLine(line);
    }
  };
};

export const startGeneration = (
  request: GenerationRequest,
  workspace: Workspace,
  onEvent: (event: GenerationEvent) => void,
): GenerationHandle => {
  const tsx = join(workspace.projectRoot, "node_modules", ".bin", "tsx");

  const child = spawn(
    "nice",
    [
      "-n",
      NICE_LEVEL,
      tsx,
      "--no-warnings",
      workspace.cliEntry,
      ...argumentsFor(request),
    ],
    {
      cwd: workspace.projectRoot,
      stdio: ["ignore", "pipe", "pipe"],
      detached: true,
      env: environmentFor(request),
    },
  );

  const emit = (line: string): void => {
    const event = parseEventLine(line);

    if (event !== null) {
      onEvent(event);
    }
  };

  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  child.stdout.on("data", lineReader(emit));
  child.stderr.on("data", lineReader(emit));

  child.on("error", (error) =>
    onEvent({ kind: "failed", message: error.message }),
  );

  let cancelled = false;

  child.on("close", (code, signal) => {
    if (!cancelled && code !== 0 && signal === null) {
      onEvent({
        kind: "failed",
        message: `Generation exited with code ${code}.`,
      });
    }
  });

  return {
    cancel: () => {
      cancelled = true;

      if (child.pid !== undefined) {
        try {
          process.kill(-child.pid, "SIGTERM");
        } catch {
          child.kill("SIGTERM");
        }
      }
    },
  };
};
