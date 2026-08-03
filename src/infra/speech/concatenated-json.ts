type ScanState = {
  readonly depth: number;
  readonly insideString: boolean;
  readonly escaped: boolean;
  readonly objectStart: number;
  readonly slices: readonly string[];
};

const INITIAL_STATE: ScanState = {
  depth: 0,
  insideString: false,
  escaped: false,
  objectStart: 0,
  slices: [],
};

const scanCharacter =
  (raw: string) =>
  (state: ScanState, character: string, index: number): ScanState => {
    if (state.escaped) {
      return { ...state, escaped: false };
    }

    if (state.insideString) {
      if (character === "\\") {
        return { ...state, escaped: true };
      }

      return character === '"' ? { ...state, insideString: false } : state;
    }

    if (character === '"') {
      return { ...state, insideString: true };
    }

    if (character === "{") {
      return {
        ...state,
        depth: state.depth + 1,
        objectStart: state.depth === 0 ? index : state.objectStart,
      };
    }

    if (character !== "}") {
      return state;
    }

    const depth = state.depth - 1;

    return depth === 0
      ? {
          ...state,
          depth,
          slices: [...state.slices, raw.slice(state.objectStart, index + 1)],
        }
      : { ...state, depth };
  };

const parseOrNull = (slice: string): unknown => {
  try {
    return JSON.parse(slice);
  } catch {
    return null;
  }
};

export const parseConcatenatedJson = (raw: string): readonly unknown[] =>
  raw
    .split("")
    .reduce(scanCharacter(raw), INITIAL_STATE)
    .slices.map(parseOrNull)
    .filter((parsed) => parsed !== null);
