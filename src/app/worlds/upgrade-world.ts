import type { StoragePort } from "../../core";
import { isPackageFile, upgradeWorldFiles } from "../../workweek";
import { emptyProgress, loadProgress, saveProgress } from "./progress";
import { copyWorld, type MadeWorld } from "./store";

const packageIn = (texts: ReadonlyMap<string, string>): string | undefined =>
  [...texts.keys()].find(isPackageFile);

/** Whether a file says it is of the older format, however broken the rest of its world is. */
function looksOld(text: string): boolean {
  try {
    const doc = JSON.parse(text) as { format?: unknown; version?: unknown; simplename?: unknown };
    if (typeof doc.format !== "string" || !doc.format.startsWith("9to5-")) return false;
    return (
      (doc.format === "9to5-blueprint" && doc.version === 2) || typeof doc.simplename !== "string"
    );
  } catch {
    return false;
  }
}

/** Whether the upgrade has anything to do for a world with these files. */
export function needsUpgrade(texts: ReadonlyMap<string, string>): boolean {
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

/**
 * Makes an upgraded copy of one of your worlds, with its records. The original is only read, so
 * nothing is lost if the result is not what was wanted. Throws, having written nothing, when a
 * file is missing or is not valid JSON.
 */
export async function upgradeWorldCopy(
  storage: StoragePort,
  from: { readonly id: string; readonly name: string },
): Promise<MadeWorld> {
  const made = await copyWorld(
    storage,
    from,
    (texts) => {
      const name = packageIn(texts);
      if (name === undefined) throw new Error("This world has no .world file.");
      const { changed, removed } = upgradeWorldFiles(name, texts);
      for (const [path, text] of changed) texts.set(path, text);
      for (const path of removed) texts.delete(path);
    },
    "upgraded",
  );
  const records = await loadProgress(storage, from.id);
  if (JSON.stringify(records) !== JSON.stringify(emptyProgress()))
    await saveProgress(storage, made.id, records);
  return made;
}
