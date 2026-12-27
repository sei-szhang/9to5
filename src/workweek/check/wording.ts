import { APP_NAMES, stationWords, type StationApp, type StationWords } from "../starting-point";
import { type WorldFiles, type WorldPaths, type WorldProblem } from "../types";

/** The files whose words a player reads; question and puzzle banks are about the real world. */
const TEXT_FILES = [
  "setup",
  "playerSchedule",
  "scheduleBank",
  "taskBank",
  "dialogueBank",
  "peopleBank",
  "furnishingBank",
  "pictures",
  "endings",
  "collectibles",
  "access",
] as const satisfies readonly (keyof WorldFiles & keyof WorldPaths)[];

/** The apps whose usual name stands out in a sentence; "tasks" or "map" are everyday words. */
const TELLTALE_APPS: readonly StationApp[] = ["inbox", "ai", "leaveWork"];

/** Each word a world gave up, and what it calls the thing now. */
function givenUp(words: StationWords): readonly (readonly [string, RegExp, string])[] {
  const out: (readonly [string, RegExp, string])[] = [];
  if (words.renamed) out.push(["computer", /\bcomputers?\b/i, words.name]);
  if (words.desktop !== "Desktop") out.push(["desktop", /\bdesktops?\b/i, words.desktop]);
  for (const id of TELLTALE_APPS) {
    const usual = APP_NAMES[id];
    if (words.apps[id] === usual) continue;
    out.push([usual, new RegExp(`\\b${usual}\\b`, "i"), words.apps[id]]);
  }
  return out;
}

/** The sentences and names under `value`, each with the id of what holds it. */
function* texts(
  value: unknown,
  id: string | undefined,
  key: string,
): Generator<readonly [string | undefined, string]> {
  if (typeof value === "string") {
    // A word alone is an id, a path or a kind, unless it is what something is called.
    if (value.includes(" ") || key === "name" || key === "title" || key === "label")
      yield [id, value];
  } else if (Array.isArray(value)) {
    for (const v of value) yield* texts(v, id, key);
  } else if (typeof value === "object" && value !== null) {
    const own = (value as { id?: unknown }).id;
    const at = typeof own === "string" ? own : id;
    for (const [k, v] of Object.entries(value)) yield* texts(v, at, k);
  }
}

/**
 * Warnings for a world whose own texts still use a word its starting point replaced (SCR-2003):
 * one for each file and word, naming the first place. `intro` is the scenario's start popup.
 */
export function checkWording(
  files: WorldFiles,
  intro?: { readonly file: string; readonly value: unknown },
): WorldProblem[] {
  const gone = givenUp(stationWords(files.startingPoint));
  if (gone.length === 0) return [];
  const sources = [
    ...TEXT_FILES.map((k) => ({ file: files.setup.files[k], value: files[k] as unknown })),
    ...(intro ? [intro] : []),
  ];
  return sources.flatMap(({ file, value }) => {
    if (file === undefined || value === undefined) return [];
    const all = [...texts(value, undefined, "")];
    return gone.flatMap(([usual, pattern, now]): WorldProblem[] => {
      const found = all.find(([, text]) => pattern.test(text));
      if (!found) return [];
      const [id, text] = found;
      const message = `"${text}" says "${usual}"; this world calls it "${now}".`;
      return [{ file, id, message, severity: "warning" }];
    });
  });
}
