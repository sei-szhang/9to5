import { stationWords } from "../starting-point";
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
 * Warnings for a world whose own texts still say "computer" where its starting point is something
 * else (SCR-2003): one for each file, naming the first place. `intro` is the scenario's start popup.
 */
export function checkWording(
  files: WorldFiles,
  intro?: { readonly file: string; readonly value: unknown },
): WorldProblem[] {
  const words = stationWords(files.startingPoint);
  if (!words.renamed) return [];
  const sources = [
    ...TEXT_FILES.map((k) => ({ file: files.setup.files[k], value: files[k] })),
    ...(intro ? [intro] : []),
  ];
  return sources.flatMap(({ file, value }): WorldProblem[] => {
    if (file === undefined || value === undefined) return [];
    const found = [...texts(value, undefined, "")].find(([, text]) => /\bcomputers?\b/i.test(text));
    if (!found) return [];
    const [id, text] = found;
    const message = `"${text}" says "computer"; this world calls it "${words.name}".`;
    return [{ file, id, message, severity: "warning" }];
  });
}
