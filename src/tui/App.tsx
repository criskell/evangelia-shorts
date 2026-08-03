/** @jsxImportSource @opentui/react */
import type { SelectOption } from "@opentui/core";
import { useKeyboard, useRenderer } from "@opentui/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { ENV_VARS, displayValue } from "../core/config/catalog.ts";
import { readEnvValues, saveEnvValue } from "../infra/config/env-store.ts";
import type { LibraryEntry } from "../core/library/records.ts";
import {
  describePublications,
  publicationFor,
} from "../core/library/records.ts";
import { PALETTE } from "../domain/palette.ts";
import type { Theme, Verse } from "../domain/verse.ts";
import { THEMES, isFromTheme } from "../domain/verse.ts";
import type { Workspace } from "../pipeline/workspace.ts";
import type { GenerationEvent } from "../protocol.ts";
import type { GenerationHandle } from "./generation.ts";
import { startGeneration } from "./generation.ts";
import {
  listLibrary,
  markPublished,
  writeCaptionFor,
} from "./library-client.ts";
import type { RunStatus } from "./run-state.ts";
import { IDLE, reduceRun } from "./run-state.ts";
import type { Settings, SettingsContext } from "./settings.ts";
import {
  SETTING_FIELDS,
  cycleSettingAt,
  cycleSettingByKey,
} from "./settings.ts";
import type { SourceState } from "./source.ts";
import {
  EMPTY_SOURCE,
  SOURCE_MODES,
  describeSource,
  sourceArguments,
  sourceBlocker,
} from "./source.ts";

const COLORS = {
  accent: PALETTE.accent,
  text: PALETTE.ink,
  dim: PALETTE.muted,
  border: "#3A3A3A",
} as const;

const STATUS_COLOR: Record<RunStatus, string> = {
  idle: PALETTE.accent,
  running: PALETTE.accent,
  done: PALETTE.good,
  failed: PALETTE.bad,
};

const ENTRY_COLOR: Record<GenerationEvent["kind"], string> = {
  verse: PALETTE.muted,
  soundtrack: PALETTE.muted,
  progress: PALETTE.muted,
  warning: PALETTE.accent,
  done: PALETTE.good,
  failed: PALETTE.bad,
};

const PROGRESS_WIDTH = 28;
const LOG_HEIGHT = 8;
const SETTINGS_HEIGHT = SETTING_FIELDS.length + 2;
const LABEL_WIDTH = 13;
const ALL_THEMES = "all";

const PANES = ["source", "input", "settings"] as const;
type Pane = (typeof PANES)[number];
const SCREENS = ["studio", "library", "environment"] as const;
type Screen = (typeof SCREENS)[number];

const SOURCE_OPTIONS: SelectOption[] = SOURCE_MODES.map((mode) => ({
  name: mode,
  description: "",
}));

const THEME_OPTIONS: SelectOption[] = [
  { name: ALL_THEMES, description: "" },
  ...THEMES.map((theme) => ({ name: theme, description: "" })),
];

type AppProps = {
  readonly verses: readonly Verse[];
  readonly workspace: Workspace;
  readonly settings: Settings;
  readonly backgroundDirectory: string | null;
  readonly translations: readonly string[];
  readonly createdEnv: boolean;
};

const progressBar = (ratio: number): string => {
  const filled = Math.round(ratio * PROGRESS_WIDTH);
  return `${"█".repeat(filled)}${"░".repeat(PROGRESS_WIDTH - filled)}`;
};

export const App = ({
  verses,
  workspace,
  settings: initialSettings,
  backgroundDirectory,
  translations,
  createdEnv,
}: AppProps) => {
  const renderer = useRenderer();

  const [screen, setScreen] = useState<Screen>("studio");
  const [pane, setPane] = useState<Pane>("input");
  const [theme, setTheme] = useState<Theme | null>(null);
  const [source, setSource] = useState<SourceState>(EMPTY_SOURCE);
  const [settings, setSettings] = useState(initialSettings);
  const [entries, setEntries] = useState<readonly LibraryEntry[]>([]);
  const [libraryIndex, setLibraryIndex] = useState(0);
  const [fieldIndex, setFieldIndex] = useState(0);
  const [envValues, setEnvValues] = useState<ReadonlyMap<string, string>>(() =>
    readEnvValues(workspace.envFile),
  );
  const [envIndex, setEnvIndex] = useState(0);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const draftRef = useRef("");
  const [notice, setNotice] = useState<string | null>(
    createdEnv
      ? "Created .env from .env.example. Everything in it is optional."
      : null,
  );
  const [busy, setBusy] = useState(false);

  const [run, dispatch] = useReducer(reduceRun, IDLE);
  const running = useRef<GenerationHandle | null>(null);

  const context = useMemo<SettingsContext>(
    () => ({ backgroundDirectory, translations }),
    [backgroundDirectory, translations],
  );

  const shown = useMemo(
    () => (theme === null ? verses : verses.filter(isFromTheme(theme))),
    [verses, theme],
  );

  const settingOptions = useMemo<SelectOption[]>(
    () =>
      SETTING_FIELDS.map((field) => ({
        name: `${field.label.padEnd(LABEL_WIDTH)}${field.describe(settings, context)}`,
        description: "",
      })),
    [settings, context],
  );

  const verseOptions = useMemo<SelectOption[]>(
    () => shown.map((verse) => ({ name: verse.reference, description: "" })),
    [shown],
  );

  const libraryOptions = useMemo<SelectOption[]>(
    () =>
      entries.map((entry) => ({
        name: `${entry.short.id.padEnd(22)}${describePublications(entry)}`,
        description: "",
      })),
    [entries],
  );

  const selectedEntry =
    entries[Math.min(libraryIndex, entries.length - 1)] ?? null;

  const refreshLibrary = useCallback(async () => {
    const listed = await listLibrary(workspace);

    if (listed.ok) {
      setEntries(listed.value);
    } else {
      setNotice(listed.error);
    }
  }, [workspace]);

  useEffect(() => {
    void refreshLibrary();
  }, [refreshLibrary]);

  const latest = useRef({ source, settings, status: run.status, theme });
  latest.current = { source, settings, status: run.status, theme };

  const generate = (): void => {
    const current = latest.current;
    const blocker = sourceBlocker(current.source);

    if (blocker !== null) {
      setNotice(blocker);
      return;
    }

    if (current.status === "running") {
      return;
    }

    setNotice(null);
    dispatch({ kind: "start" });
    running.current = startGeneration(
      {
        source: [
          ...sourceArguments(current.source, current.settings.translation),
          ...(current.theme === null ? [] : ["--theme", current.theme]),
        ],
        settings: current.settings,
        backgroundDirectory,
      },
      workspace,
      (event) => {
        dispatch(event);

        if (event.kind === "done") {
          void refreshLibrary();
        }
      },
    );
  };

  const runLibraryAction = (
    action: (id: string) => Promise<{ ok: boolean; error?: string }>,
    label: string,
  ): void => {
    if (selectedEntry === null || busy) {
      return;
    }

    setBusy(true);
    setNotice(`${label}…`);

    void action(selectedEntry.short.id).then((outcome) => {
      setBusy(false);
      setNotice(outcome.ok ? `${label}: done.` : (outcome.error ?? "failed"));
      void refreshLibrary();
    });
  };

  const typing =
    screen === "studio" && pane === "input" && source.mode !== "curated";

  useKeyboard((key) => {
    if (key.name === "c" && key.ctrl) {
      running.current?.cancel();
      renderer.destroy();
      process.exit(0);
    }

    if (key.name === "b" && key.ctrl) {
      setEditingKey(null);
      setScreen(
        (current) =>
          SCREENS[(SCREENS.indexOf(current) + 1) % SCREENS.length] ?? current,
      );
      return;
    }

    if (screen === "environment") {
      if (editingKey !== null) {
        if (key.name === "escape") {
          setEditingKey(null);
        }

        if (key.name === "return" || (key.name === "s" && key.ctrl)) {
          commitEnv(draftRef.current);
        }

        return;
      }

      const spec = ENV_VARS[envIndex];

      if (key.name === "return" && spec !== undefined) {
        const current = envValues.get(spec.key) ?? "";
        draftRef.current = current;
        setDraft(current);
        setEditingKey(spec.key);
      }

      if (key.name === "q") {
        renderer.destroy();
        process.exit(0);
      }

      return;
    }

    if (screen === "library") {
      if (key.name === "l") {
        runLibraryAction(
          (id) =>
            writeCaptionFor(workspace, id, latest.current.settings.platform),
          `caption ${latest.current.settings.platform}`,
        );
      }

      if (key.name === "p") {
        runLibraryAction(
          (id) =>
            markPublished(workspace, id, latest.current.settings.platform),
          `published on ${latest.current.settings.platform}`,
        );
      }

      if (key.name === "q") {
        renderer.destroy();
        process.exit(0);
      }

      return;
    }

    if (key.name === "tab") {
      const fieldCount =
        source.mode === "text" ? 3 : source.mode === "bible" ? 2 : 0;

      if (pane === "input" && fieldIndex + 1 < fieldCount) {
        setFieldIndex((current) => current + 1);
        return;
      }

      setFieldIndex(0);
      setPane(
        (current) =>
          PANES[(PANES.indexOf(current) + 1) % PANES.length] ?? current,
      );
      return;
    }

    if (typing) {
      if (key.name === "return") {
        generate();
      }

      return;
    }

    if (key.name === "q") {
      running.current?.cancel();
      renderer.destroy();
      process.exit(0);
    }

    if (key.name === "m" && run.status !== "running") {
      setSettings((current) => cycleSettingByKey(current, context, "music"));
    }

    if (key.name === "g") {
      generate();
    }

    if (key.name === "escape" && run.status === "running") {
      running.current?.cancel();
      dispatch({ kind: "failed", message: "cancelled" });
    }
  });

  const envOptions: SelectOption[] = ENV_VARS.map((spec) => ({
    name: `${spec.key.padEnd(21)}${displayValue(spec, envValues.get(spec.key) ?? "")}`,
    description: "",
  }));

  const selectedSpec =
    ENV_VARS[Math.min(envIndex, ENV_VARS.length - 1)] ?? null;

  const commitEnv = (value: string): void => {
    if (editingKey === null) {
      return;
    }

    const saved = saveEnvValue(workspace.envFile, editingKey, value.trim());

    setEditingKey(null);
    setNotice(
      saved.ok
        ? `${editingKey} saved. It applies to the next renders.`
        : saved.error,
    );

    if (saved.ok) {
      setEnvValues(readEnvValues(workspace.envFile));
    }
  };

  if (screen === "environment") {
    return (
      <box key="environment" flexDirection="column" height="100%" padding={1}>
        <text fg={COLORS.accent}>evangelia · environment</text>

        <box flexDirection="row" flexGrow={1} marginTop={1}>
          <box flexDirection="column" width="58%">
            <box
              border
              borderColor={editingKey === null ? COLORS.accent : COLORS.border}
              title=".env"
              flexGrow={1}
            >
              <select
                options={envOptions}
                flexGrow={1}
                focused={editingKey === null}
                showDescription={false}
                wrapSelection
                selectedTextColor={COLORS.accent}
                onChange={setEnvIndex}
              />
            </box>
          </box>

          <box flexDirection="column" flexGrow={1} marginLeft={1}>
            <box border borderColor={COLORS.border} title="optional" height={7}>
              <text fg={COLORS.text}>
                {selectedSpec === null
                  ? ""
                  : `${selectedSpec.hint}\n\n${selectedSpec.withoutIt}`}
              </text>
            </box>

            <box
              border
              borderColor={editingKey === null ? COLORS.border : COLORS.accent}
              title={editingKey === null ? "value" : `editing ${editingKey}`}
              flexGrow={1}
              marginTop={1}
            >
              {editingKey === null ? (
                <text fg={COLORS.dim}>enter to edit</text>
              ) : (
                <input
                  key={editingKey}
                  value={draft}
                  focused
                  onInput={(value) => {
                    draftRef.current = value;
                  }}
                />
              )}
            </box>
          </box>
        </box>

        <text fg={notice === null ? COLORS.dim : COLORS.accent}>
          {notice ?? ""}
        </text>
        <text fg={COLORS.dim}>
          up/down move · enter edit and save (or ctrl+s) · esc cancel · ctrl+b
          studio · q quit
        </text>
      </box>
    );
  }

  if (screen === "library") {
    return (
      <box key="library" flexDirection="column" height="100%" padding={1}>
        <text fg={COLORS.accent}>evangelia · library</text>

        <box flexDirection="row" flexGrow={1} marginTop={1}>
          <box flexDirection="column" width="46%">
            <box
              border
              borderColor={COLORS.accent}
              title={`videos (${entries.length})`}
              flexGrow={1}
            >
              <select
                options={libraryOptions}
                flexGrow={1}
                focused
                showDescription={false}
                wrapSelection
                selectedTextColor={COLORS.accent}
                onChange={setLibraryIndex}
              />
            </box>
          </box>

          <box flexDirection="column" flexGrow={1} marginLeft={1}>
            <box border borderColor={COLORS.border} title="short" height={4}>
              <text fg={COLORS.text}>
                {selectedEntry === null
                  ? "—"
                  : `${selectedEntry.short.reference}\n${selectedEntry.short.translation ?? "own text"} · ${selectedEntry.short.createdAt.slice(0, 10)}`}
              </text>
            </box>

            <box
              border
              borderColor={COLORS.border}
              title={`caption · ${settings.platform}`}
              flexGrow={1}
              marginTop={1}
            >
              <text fg={COLORS.dim}>
                {selectedEntry === null
                  ? ""
                  : (publicationFor(selectedEntry, settings.platform)
                      ?.caption ?? "not written yet — press l")}
              </text>
            </box>
          </box>
        </box>

        <text fg={notice === null ? COLORS.dim : COLORS.accent}>
          {notice ?? `current network: ${settings.platform}`}
        </text>
        <text fg={COLORS.dim}>
          up/down move · l caption · p published · ctrl+b environment · q quit
        </text>
      </box>
    );
  }

  return (
    <box key="studio" flexDirection="column" height="100%" padding={1}>
      <text fg={COLORS.accent}>evangelia · studio</text>

      <box flexDirection="row" marginTop={1}>
        <box
          border
          borderColor={pane === "source" ? COLORS.accent : COLORS.border}
          title="source"
          height={3}
          width="34%"
        >
          <tab-select
            options={SOURCE_OPTIONS}
            focused={pane === "source"}
            onChange={(index) =>
              setSource((current) => ({
                ...current,
                mode: SOURCE_MODES[index] ?? current.mode,
              }))
            }
          />
        </box>

        <box
          border
          borderColor={COLORS.border}
          title="theme"
          height={3}
          flexGrow={1}
          marginLeft={1}
        >
          <tab-select
            options={THEME_OPTIONS}
            focused={false}
            onChange={(index) =>
              setTheme(index === 0 ? null : (THEMES[index - 1] ?? null))
            }
          />
        </box>
      </box>

      <box flexDirection="row" flexGrow={1} marginTop={1}>
        <box flexDirection="column" width="46%">
          {source.mode === "curated" ? (
            <box
              border
              borderColor={pane === "input" ? COLORS.accent : COLORS.border}
              title={`verses (${shown.length})`}
              flexGrow={1}
            >
              <select
                key={theme ?? ALL_THEMES}
                options={verseOptions}
                flexGrow={1}
                focused={pane === "input"}
                showDescription={false}
                wrapSelection
                selectedTextColor={COLORS.accent}
                onChange={(index) =>
                  setSource((current) => ({
                    ...current,
                    curatedReference: shown[index]?.reference ?? null,
                  }))
                }
                onSelect={generate}
              />
            </box>
          ) : (
            <box
              border
              borderColor={pane === "input" ? COLORS.accent : COLORS.border}
              title={source.mode === "bible" ? "reference" : "free text"}
              flexGrow={1}
              flexDirection="column"
            >
              <input
                placeholder={
                  source.mode === "bible" ? "João 3:16" : "Provérbios 3:5"
                }
                value={source.reference}
                focused={pane === "input" && fieldIndex === 0}
                onInput={(value) =>
                  setSource((current) => ({ ...current, reference: value }))
                }
              />
              {source.mode === "text" && (
                <input
                  placeholder="verse text"
                  value={source.text}
                  focused={pane === "input" && fieldIndex === 1}
                  onInput={(value) =>
                    setSource((current) => ({ ...current, text: value }))
                  }
                />
              )}
              <input
                placeholder="reflection (empty = written by the model)"
                value={source.reflection}
                focused={
                  pane === "input" &&
                  fieldIndex === (source.mode === "text" ? 2 : 1)
                }
                onInput={(value) =>
                  setSource((current) => ({ ...current, reflection: value }))
                }
              />
            </box>
          )}

          <box
            border
            borderColor={pane === "settings" ? COLORS.accent : COLORS.border}
            title="settings"
            height={SETTINGS_HEIGHT}
            marginTop={1}
          >
            <select
              options={settingOptions}
              flexGrow={1}
              focused={pane === "settings"}
              showDescription={false}
              wrapSelection
              selectedTextColor={COLORS.accent}
              onSelect={(index) =>
                setSettings((current) =>
                  cycleSettingAt(current, context, index),
                )
              }
            />
          </box>
        </box>

        <box flexDirection="column" flexGrow={1} marginLeft={1}>
          <box border borderColor={COLORS.border} title="short" flexGrow={1}>
            <text fg={COLORS.text}>{describeSource(source)}</text>
          </box>

          <box
            border
            borderColor={COLORS.border}
            title={`render · ${run.status}`}
            flexDirection="column"
            marginTop={1}
            height={LOG_HEIGHT}
          >
            <text fg={STATUS_COLOR[run.status]}>
              {`${progressBar(run.ratio)} ${Math.round(run.ratio * 100)}%`}
            </text>
            {run.entries.map((entry, index) => (
              <text key={`${index}-${entry.text}`} fg={ENTRY_COLOR[entry.kind]}>
                {entry.text}
              </text>
            ))}
          </box>
        </box>
      </box>

      <text fg={notice === null ? COLORS.dim : COLORS.accent}>
        {notice ?? ""}
      </text>
      <text fg={COLORS.dim}>
        tab pane · enter or g render · m music · esc cancel · ctrl+b library · q
        quit
      </text>
    </box>
  );
};
