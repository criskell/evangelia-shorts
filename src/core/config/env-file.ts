const ASSIGNMENT = /^\s*([A-Z][A-Z0-9_]*)\s*=(.*)$/;

const unquote = (raw: string): string => {
  const trimmed = raw.trim();

  if (trimmed.length >= 2) {
    const first = trimmed[0];
    const last = trimmed[trimmed.length - 1];

    if ((first === '"' || first === "'") && first === last) {
      return trimmed.slice(1, -1);
    }
  }

  return trimmed;
};

const needsQuotes = (value: string): boolean => /[\s#"']/.test(value);

const serialize = (key: string, value: string): string =>
  needsQuotes(value)
    ? `${key}="${value.replace(/"/g, '\\"')}"`
    : `${key}=${value}`;

export const parseEnvLines = (
  lines: readonly string[],
): Map<string, string> => {
  const values = new Map<string, string>();

  for (const line of lines) {
    const match = ASSIGNMENT.exec(line);

    if (match?.[1] !== undefined && match[2] !== undefined) {
      values.set(match[1], unquote(match[2]));
    }
  }

  return values;
};

export const applyEnvPatch = (
  lines: readonly string[],
  patch: ReadonlyMap<string, string>,
): readonly string[] => {
  const pending = new Map(patch);

  const updated = lines.map((line) => {
    const match = ASSIGNMENT.exec(line);
    const key = match?.[1];

    if (key === undefined || !pending.has(key)) {
      return line;
    }

    const value = pending.get(key) ?? "";
    pending.delete(key);

    return serialize(key, value);
  });

  if (pending.size === 0) {
    return updated;
  }

  const appended = [...pending].map(([key, value]) => serialize(key, value));
  const separator = updated.at(-1)?.trim() === "" ? [] : [""];

  return [...updated, ...separator, ...appended];
};
