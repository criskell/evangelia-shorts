import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { applyEnvPatch, parseEnvLines } from "../../core/config/env-file.ts";
import type { Result } from "../../domain/result.ts";
import { fail, succeed } from "../../domain/result.ts";
import { describeError } from "../errors.ts";

const readLines = (path: string): readonly string[] => {
  try {
    return readFileSync(path, "utf8").split("\n");
  } catch {
    return [];
  }
};

export const ensureEnvFile = (path: string, examplePath: string): boolean => {
  if (existsSync(path)) {
    return false;
  }

  try {
    if (existsSync(examplePath)) {
      copyFileSync(examplePath, path);
    } else {
      writeFileSync(path, "", "utf8");
    }

    return true;
  } catch {
    return false;
  }
};

export const readEnvValues = (path: string): ReadonlyMap<string, string> =>
  parseEnvLines(readLines(path));

export const saveEnvValue = (
  path: string,
  key: string,
  value: string,
): Result<void> => {
  try {
    const patched = applyEnvPatch(readLines(path), new Map([[key, value]]));
    writeFileSync(path, patched.join("\n"), "utf8");

    return succeed(undefined);
  } catch (error) {
    return fail(`Could not write ${path}: ${describeError(error)}`);
  }
};
