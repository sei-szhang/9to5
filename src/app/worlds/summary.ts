/** A folder's row, from its files; the hosted build works it out ahead (SCR-2550). */
import { summarizeWorld, type Shelf, type WorldSource, type WorldSummary } from "./analyze";

/** Parses JSON text; undefined when it is not valid JSON. */
export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

const linesOf = (text: string): number => text.trimEnd().split("\n").length;

/** Where a folder came from: `preset` ships with the game, `user` is yours. */
export function sourceOf(id: string): WorldSource | undefined {
  if (id.startsWith("preset/")) return "preset";
  if (id.startsWith("user/")) return "user";
  return undefined;
}

/** What {@link summarize} reads of a folder. */
export interface Summarized {
  readonly id: string;
  readonly shelf?: Shelf | undefined;
  readonly files: ReadonlyMap<string, unknown>;
  readonly raw?: ReadonlyMap<string, string> | undefined;
  readonly bytes?: number | undefined;
}

/**
 * Lines of every JSON file as the editor shows it, so the same world counts the same wherever
 * it is kept.
 */
function jsonLines(folder: Summarized): number {
  let n = 0;
  for (const doc of folder.files.values()) n += linesOf(JSON.stringify(doc, null, 2));
  for (const text of folder.raw?.values() ?? []) n += linesOf(text);
  return n;
}

/** The summary row of a folder's files. */
export function summarize(folder: Summarized): WorldSummary {
  const summary = summarizeWorld({
    id: folder.id,
    source: sourceOf(folder.id) ?? "user",
    shelf: folder.shelf,
    files: folder.files,
    raw: folder.raw ?? new Map(),
  });
  return { ...summary, size: { lines: jsonLines(folder), bytes: folder.bytes ?? 0 } };
}
