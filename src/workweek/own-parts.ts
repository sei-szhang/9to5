/**
 * What one scenario has of its own in a shared element: the file holds the defaults at the top and,
 * under `scenarios`, by scenario id, what that scenario changes (SCR-2650).
 */
import type { WorldPaths, WorldProblem } from "./types";

type Entry = Readonly<Record<string, unknown>>;

/** The slots whose lists are merged entry by entry, and what names an entry of each list. */
const LISTS: Readonly<Partial<Record<keyof WorldPaths, Record<string, (e: Entry) => string>>>> = {
  finishes: {
    roomOverrides: (e) => `${String(e.floorId)}/${String(e.spaceId)}`,
    doorColors: (e) => String(e.connectionId),
    windows: (e) => String(e.id),
  },
  furnishingLayout: { placements: (e) => String(e.id) },
  pictures: { pictures: (e) => String(e.id) },
};

/** The list a scenario's `remove` takes entries out of. */
const REMOVABLE: Readonly<Partial<Record<keyof WorldPaths, string>>> = {
  furnishingLayout: "placements",
  pictures: "pictures",
};

/** The elements in which a scenario may have parts of its own. */
export const SHARED_SLOTS = [
  "finishes",
  "furnishingLayout",
  "pictures",
  "access",
  "playerSchedule",
  "sounds",
] as const;

/** Each `own` entry takes the place of the default with its key, or is added at the end. */
function mergeList(
  defaults: readonly Entry[],
  own: readonly Entry[],
  keyOf: (e: Entry) => string,
): Entry[] {
  const out = new Map(defaults.map((e) => [keyOf(e), e]));
  for (const e of own) out.set(keyOf(e), e);
  return [...out.values()];
}

/** The keys a list has more than once. */
const repeated = (list: readonly Entry[], keyOf: (e: Entry) => string): string[] =>
  list.map(keyOf).filter((k, i, all) => all.indexOf(k) !== i);

/**
 * A shared element as one scenario plays it. A list of finishes, furnishings or pictures is merged
 * entry by entry; every other field its `scenarios` entry names takes the place of the file's own.
 * `scenarios` stays, so that unknown ids can be reported.
 */
export function forOwnScenario(
  slot: (typeof SHARED_SLOTS)[number],
  file: string,
  doc: unknown,
  scenarioId: string | undefined,
  problems: WorldProblem[],
): unknown {
  const own = (doc as { scenarios?: Record<string, Entry> } | undefined)?.scenarios;
  const mine = scenarioId === undefined ? undefined : own?.[scenarioId];
  if (!mine) return doc;
  const lists = LISTS[slot] ?? {};
  const { remove, ...fields } = mine;
  const out: Record<string, unknown> = { ...(doc as Entry) };
  for (const [field, value] of Object.entries(fields)) {
    const keyOf = lists[field];
    if (!keyOf) {
      out[field] = value;
      continue;
    }
    for (const id of repeated(value as Entry[], keyOf))
      problems.push({ file, id, message: `Listed twice for scenario "${String(scenarioId)}".` });
    out[field] = mergeList((out[field] ?? []) as Entry[], value as Entry[], keyOf);
  }
  const from = REMOVABLE[slot];
  if (from !== undefined && Array.isArray(remove)) {
    const gone = new Set(remove as string[]);
    const list = out[from] as Entry[];
    const there = new Set(list.map((e) => e.id));
    for (const id of gone)
      if (!there.has(id)) problems.push({ file, id, message: "There is nothing to remove." });
    out[from] = list.filter((e) => !gone.has(e.id as string));
  }
  return out;
}
