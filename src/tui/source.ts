import { CLI_FLAGS } from "../protocol.ts";

export const SOURCE_MODES = ["bible", "text"] as const;
export type SourceMode = (typeof SOURCE_MODES)[number];

export type SourceState = {
  readonly mode: SourceMode;
  readonly reference: string;
  readonly text: string;
  readonly reflection: string;
};

export const EMPTY_SOURCE: SourceState = {
  mode: "bible",
  reference: "",
  text: "",
  reflection: "",
};

export const nextSourceMode = (mode: SourceMode): SourceMode => {
  const index = SOURCE_MODES.indexOf(mode);
  return SOURCE_MODES[(index + 1) % SOURCE_MODES.length] ?? mode;
};

export const describeSource = (state: SourceState): string => {
  switch (state.mode) {
    case "bible":
      return state.reference.trim() === ""
        ? "type a reference"
        : state.reference.trim();
    case "text":
      return state.reference.trim() === ""
        ? "type a label and the text"
        : state.reference.trim();
  }
};

export const sourceBlocker = (state: SourceState): string | null => {
  switch (state.mode) {
    case "bible":
      return state.reference.trim() === ""
        ? "Type the reference, like João 3:16."
        : null;
    case "text": {
      if (state.reference.trim() === "") {
        return "Type a label for the short, like Provérbios 3:5.";
      }

      if (state.text.trim() === "") {
        return "Type the text that appears in the video.";
      }

      return null;
    }
  }
};

export const sourceArguments = (
  state: SourceState,
  translation: string,
): readonly string[] => {
  switch (state.mode) {
    case "bible":
      return [
        CLI_FLAGS.lookup,
        state.reference.trim(),
        CLI_FLAGS.translation,
        translation,
        ...(state.reflection.trim() === ""
          ? []
          : [CLI_FLAGS.reflection, state.reflection.trim()]),
      ];
    case "text":
      return [
        CLI_FLAGS.reference,
        state.reference.trim(),
        CLI_FLAGS.text,
        state.text.trim(),
        ...(state.reflection.trim() === ""
          ? []
          : [CLI_FLAGS.reflection, state.reflection.trim()]),
      ];
  }
};
