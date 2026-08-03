import { spawn } from "node:child_process";
import { join } from "node:path";
import type { Result } from "../domain/result.ts";
import { fail, succeed } from "../domain/result.ts";
import type { Workspace } from "../pipeline/workspace.ts";

export const runCommand = (
  workspace: Workspace,
  args: readonly string[],
): Promise<Result<string>> =>
  new Promise((resolve) => {
    const tsx = join(workspace.projectRoot, "node_modules", ".bin", "tsx");
    const child = spawn(tsx, ["--no-warnings", workspace.cliEntry, ...args], {
      cwd: workspace.projectRoot,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let out = "";
    let err = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      out += chunk;
    });
    child.stderr.on("data", (chunk: string) => {
      err += chunk;
    });

    child.on("error", (error) => resolve(fail(error.message)));

    child.on("close", (code) => {
      if (code === 0) {
        resolve(succeed(out.trim()));
        return;
      }

      const message = err.replace(/^\s*✖\s*/m, "").trim();
      resolve(
        fail(message === "" ? `The CLI exited with code ${code}.` : message),
      );
    });
  });
