import type { StoragePort } from "../../core";
import { isPackageFile, upgradeBlueprintText, upgradeWorldFiles } from "../../workweek";
import { emptyProgress, loadProgress, saveProgress } from "./progress";
import { copyWorld, type MadeWorld } from "./store";

const packageIn = (texts: ReadonlyMap<string, string>): string | undefined =>
  [...texts.keys()].find(isPackageFile);

/** A file's `format`, `version` and `simplename`; undefined for what is not a 9to5 file. */
function headOf(text: string) {
  try {
    const doc = JSON.parse(text) as { format?: unknown; version?: unknown; simplename?: unknown };
    return typeof doc.format === "string" && doc.format.startsWith("9to5-") ? doc : undefined;
  } catch {
    return undefined;
  }
}

const oldBlueprint = (text: string): boolean => {
  const head = headOf(text);
  return head?.format === "9to5-blueprint" && head.version === 2;
};

/** Whether a file says it is of the older format, however broken the rest of its world is. */
function looksOld(text: string): boolean {
  const head = headOf(text);
  return head !== undefined && (oldBlueprint(text) || typeof head.simplename !== "string");
}

/**
 * Whether the upgrade has anything to do for a world with these files. An old blueprint counts
 * wherever it is, also with no `.world` or one that does not name it (SCR-1960).
 */
export function needsUpgrade(texts: ReadonlyMap<string, string>): boolean {
  if ([...texts.values()].some(oldBlueprint)) return true;
  const name = packageIn(texts);
  if (name === undefined) return false;
  try {
    const { changed, removed } = upgradeWorldFiles(name, texts);
    return changed.size > 0 || removed.length > 0;
  } catch {
    // It cannot be upgraded as it is; an old one is still offered, to say what is in the way.
    return [...texts.values()].some(looksOld);
  }
}

/** Upgrades the texts of a world in place: the whole world, then any blueprint still old. */
function upgradeTexts(texts: Map<string, string>): void {
  const name = packageIn(texts);
  if (name !== undefined) {
    const { changed, removed } = upgradeWorldFiles(name, texts);
    for (const [path, text] of changed) texts.set(path, text);
    for (const path of removed) texts.delete(path);
  }
  for (const [path, text] of texts)
    if (oldBlueprint(text)) texts.set(path, upgradeBlueprintText(text));
}

/**
 * Makes an upgraded copy of one of your worlds, with its records. The original is only read, so
 * nothing is lost if the result is not what was wanted. Throws, having written nothing, when a
 * file is missing or is not valid JSON.
 */
export async function upgradeWorldCopy(
  storage: StoragePort,
  from: { readonly id: string; readonly name: string },
): Promise<MadeWorld> {
  const made = await copyWorld(storage, from, upgradeTexts, "upgraded");
  const records = await loadProgress(storage, from.id);
  if (JSON.stringify(records) !== JSON.stringify(emptyProgress()))
    await saveProgress(storage, made.id, records);
  return made;
}
