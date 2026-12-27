export function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const entries = Object.keys(value as Record<string, unknown>)
      .sort()
      .map((key) => [key, sortKeys((value as Record<string, unknown>)[key])]);
    return Object.fromEntries(entries);
  }
  return value;
}

export function parseJson(text: string): unknown {
  if (!text.trim()) throw new Error("Paste JSON.");
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Invalid JSON.");
  }
}

export function formatJsonText(text: string, options: { sort?: boolean; minify?: boolean } = {}): { value: unknown; output: string; kind: string } {
  let value = parseJson(text);
  if (options.sort) value = sortKeys(value);
  const output = options.minify ? JSON.stringify(value) : JSON.stringify(value, null, 2);
  const kind = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  return { value, output, kind };
}
