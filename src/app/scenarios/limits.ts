import type { ScenarioProblem } from "../../workweek";

/** The largest JSON file of a scenario, in characters. */
export const MAX_JSON_CHARS = 2_000_000;

/** The JSON files of a folder that are too large, parsed (`docs`) or kept as text (`raw`). */
export function jsonSizeProblems(
  docs: ReadonlyMap<string, unknown>,
  raw: ReadonlyMap<string, string> = new Map(),
): ScenarioProblem[] {
  const lengths = [
    ...[...docs].map(([file, doc]) => [file, JSON.stringify(doc).length] as const),
    ...[...raw].map(([file, text]) => [file, text.length] as const),
  ];
  return lengths
    .filter(([, length]) => length > MAX_JSON_CHARS)
    .map(([file]) => ({ file, id: undefined, message: "The file is larger than 2 MB." }));
}
