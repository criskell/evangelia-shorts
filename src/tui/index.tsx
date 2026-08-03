/** @jsxImportSource @opentui/react */
import { createCliRenderer } from "@opentui/core";
import { createRoot } from "@opentui/react";
import { loadEnvironmentFile, readConfig } from "../infra/config.ts";
import { loadVerses } from "../infra/content/verse-repository.ts";
import { defaultWorkspace } from "../pipeline/workspace.ts";
import { createBibleApiGateway } from "../infra/bible/bible-api.ts";
import { ensureEnvFile } from "../infra/config/env-store.ts";
import { App } from "./App.tsx";
import type { Settings } from "./settings.ts";

const workspace = defaultWorkspace();
const createdEnv = ensureEnvFile(workspace.envFile, workspace.envExampleFile);

loadEnvironmentFile();

const verses = await loadVerses(workspace.versesFile);

if (!verses.ok) {
  process.stderr.write(`✖ ${verses.error}\n`);
  process.exit(1);
}

const config = readConfig(process.env);
const listed = await createBibleApiGateway().listTranslations();
const translations = listed.ok
  ? listed.value.map((entry) => entry.id)
  : [config.bibleTranslation];

const renderer = await createCliRenderer({ exitOnCtrlC: true });

const settings: Settings = {
  voice: config.speech.edgeVoice,
  translation: config.bibleTranslation,
  platform: "instagram",
  music: true,
  concurrency: config.renderConcurrency,
  seed: null,
  useBackgroundDirectory: config.backgroundDirectory !== null,
};

createRoot(renderer).render(
  <App
    verses={verses.value}
    workspace={workspace}
    settings={settings}
    backgroundDirectory={config.backgroundDirectory}
    translations={translations}
    createdEnv={createdEnv}
  />,
);
