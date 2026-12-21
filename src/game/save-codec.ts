import type { RunSave } from "./Scorecard";

/**
 * Morning saves as text (round-3 #98): JSON with Maps and Sets written as tagged arrays, so a
 * {@link RunSave} survives a page reload in browser storage or a file in `content/user/`.
 */

const MAP = "$map";
const SET = "$set";

function replacer(_key: string, value: unknown): unknown {
  if (value instanceof Map) return { [MAP]: [...(value as Map<unknown, unknown>)] };
  if (value instanceof Set) return { [SET]: [...(value as Set<unknown>)] };
  return value;
}

function reviver(_key: string, value: unknown): unknown {
  if (typeof value === "object" && value !== null) {
    const v = value as Record<string, unknown>;
    if (Array.isArray(v[MAP])) return new Map(v[MAP] as [unknown, unknown][]);
    if (Array.isArray(v[SET])) return new Set(v[SET] as unknown[]);
  }
  return value;
}

/** The save as text. */
export function encodeSave(save: RunSave): string {
  return JSON.stringify(save, replacer);
}

/** The save written by {@link encodeSave}, or undefined when the text is not one. */
export function decodeSave(text: string): RunSave | undefined {
  try {
    const doc = JSON.parse(text, reviver) as Partial<RunSave> | null;
    if (typeof doc !== "object" || doc === null || typeof doc.day !== "number" || !doc.stats) {
      return undefined;
    }
    return doc as RunSave;
  } catch {
    return undefined;
  }
}
