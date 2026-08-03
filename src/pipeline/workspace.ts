import { join, resolve } from "node:path";

export type Workspace = {
  readonly projectRoot: string;
  readonly publicDirectory: string;
  readonly cacheDirectory: string;
  readonly outputDirectory: string;
  readonly versesFile: string;
  readonly databaseFile: string;
  readonly envFile: string;
  readonly envExampleFile: string;
  readonly cliEntry: string;
  readonly remotionEntry: string;
  readonly previewPropsFile: string;
};

const CACHE_FOLDER_NAME = "cache";

export const resolveWorkspace = (rootDirectory: string): Workspace => {
  const publicDirectory = join(rootDirectory, "public");

  return {
    projectRoot: rootDirectory,
    publicDirectory,
    cacheDirectory: join(publicDirectory, CACHE_FOLDER_NAME),
    outputDirectory: join(rootDirectory, "out"),
    versesFile: join(rootDirectory, "content", "verses.json"),
    databaseFile: join(rootDirectory, "data", "library.db"),
    envFile: join(rootDirectory, ".env"),
    envExampleFile: join(rootDirectory, ".env.example"),
    cliEntry: join(rootDirectory, "src", "cli.ts"),
    remotionEntry: join(rootDirectory, "src", "remotion", "index.ts"),
    previewPropsFile: join(
      rootDirectory,
      "src",
      "remotion",
      "preview-props.json",
    ),
  };
};

export const defaultWorkspace = (): Workspace =>
  resolveWorkspace(resolve(import.meta.dirname, "..", ".."));

export const toStaticPath = (fileName: string): string =>
  `${CACHE_FOLDER_NAME}/${fileName}`;
