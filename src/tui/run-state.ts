import type { GenerationEvent } from "../protocol.ts";

export type RunStatus = "idle" | "running" | "done" | "failed";

export type RunEntry = {
  readonly kind: GenerationEvent["kind"];
  readonly text: string;
};

export type RunState = {
  readonly status: RunStatus;
  readonly ratio: number;
  readonly entries: readonly RunEntry[];
};

export type RunAction = GenerationEvent | { readonly kind: "start" };

const MAX_ENTRIES = 8;
const MAX_ENTRY_LENGTH = 96;

export const IDLE: RunState = { status: "idle", ratio: 0, entries: [] };

const condense = (text: string): string => {
  const flattened = text.replace(/\s+/g, " ").trim();

  return flattened.length <= MAX_ENTRY_LENGTH
    ? flattened
    : `${flattened.slice(0, MAX_ENTRY_LENGTH)}…`;
};

const describe = (event: GenerationEvent): string | null => {
  switch (event.kind) {
    case "verse":
      return `verse: ${event.reference}`;
    case "soundtrack":
      return `soundtrack: ${event.credit}`;
    case "warning":
      return `⚠ ${event.message}`;
    case "done":
      return `✔ ${event.outputPath}`;
    case "failed":
      return `✖ ${event.message}`;
    case "progress":
      return null;
  }
};

const withEntry = (
  state: RunState,
  event: GenerationEvent,
): readonly RunEntry[] => {
  const text = describe(event);

  return text === null
    ? state.entries
    : [...state.entries, { kind: event.kind, text: condense(text) }].slice(
        -MAX_ENTRIES,
      );
};

export const reduceRun = (state: RunState, action: RunAction): RunState => {
  if (action.kind === "start") {
    return { status: "running", ratio: 0, entries: [] };
  }

  const entries = withEntry(state, action);

  switch (action.kind) {
    case "progress":
      return { ...state, ratio: action.ratio };
    case "done":
      return { status: "done", ratio: 1, entries };
    case "failed":
      return { status: "failed", ratio: state.ratio, entries };
    default:
      return { ...state, entries };
  }
};
