import type { StoragePort } from "../../core";
import { BROWSER_FOLDERS_KEY, loadBrowserFolders } from "./browser";
import {
  clearCheckpoint,
  emptyProgress,
  parseProgress,
  PROGRESS_PREFIX,
  resetScores,
  type ScenarioProgress,
} from "./progress";

/**
 * The data this browser caches for 9to5 (round-3b item 19): what Settings → Data lists and resets.
 * Files on disk (a connected `content/user/` folder and its `.progress.json` files) are never
 * touched; the Scenario Inspector manages those.
 */
export type DataCategory = "scenarios" | "progress" | "checkpoints" | "settings" | "folder";

/** The categories in the order the Data tab shows them. */
export const DATA_CATEGORIES: readonly DataCategory[] = [
  "scenarios",
  "progress",
  "checkpoints",
  "settings",
  "folder",
];

/** What a category is called and holds. */
export const DATA_LABELS: Readonly<Record<DataCategory, { label: string; what: string }>> = {
  scenarios: { label: "Scenarios", what: "Scenarios saved, created or imported in this browser" },
  progress: {
    label: "EP and PP progress",
    what: "EP banks and best PP of browser-stored scenarios",
  },
  checkpoints: { label: "Checkpoints", what: "Day-end checkpoints a run can continue from" },
  settings: { label: "Settings", what: "Language model, graphics and game settings" },
  folder: { label: "Folder access", what: "The remembered content/user folder (the files stay)" },
};

/** One category with a count and a short state for the Data tab. */
export interface DataEntry {
  readonly id: DataCategory;
  /** Items held; 0 means there is nothing to reset. */
  readonly count: number;
  readonly summary: string;
}

/** What only the app knows: whether settings differ from the defaults and the folder grant. */
export interface DataContext {
  readonly settingsChanged: boolean;
  /** Name of the remembered `content/user` folder, if any. */
  readonly folderName: string | undefined;
}

/** What the app does for the categories that don't live in the blob store. */
export interface DataActions {
  readonly resetSettings: () => Promise<void>;
  readonly forgetFolder: () => Promise<void>;
}

const plural = (n: number, one: string, many = `${one}s`): string =>
  `${String(n)} ${n === 1 ? one : many}`;

/** Every stored progress record, by scenario id. */
async function allProgress(storage: StoragePort): Promise<Map<string, ScenarioProgress>> {
  const out = new Map<string, ScenarioProgress>();
  for (const k of await storage.listImageKeys()) {
    if (!k.startsWith(PROGRESS_PREFIX)) continue;
    out.set(
      k.slice(PROGRESS_PREFIX.length),
      parseProgress(await (await storage.getImage(k))?.text()),
    );
  }
  return out;
}

/** Counts what each category holds right now. */
export async function describeData(
  storage: StoragePort,
  ctx: DataContext,
): Promise<readonly DataEntry[]> {
  let scenarios: number;
  try {
    const doc: unknown = JSON.parse(
      (await (await storage.getImage(BROWSER_FOLDERS_KEY))?.text()) ?? "{}",
    );
    scenarios = typeof doc === "object" && doc !== null ? Object.keys(doc).length : 0;
  } catch {
    scenarios = 0;
  }
  const progress = await allProgress(storage);
  const scored = [...progress.values()].filter((p) => p.ep > 0 || Object.keys(p.best).length > 0);
  const checkpoints = [...progress.values()].filter((p) => p.checkpoint !== undefined);
  return [
    { id: "scenarios", count: scenarios, summary: plural(scenarios, "scenario") },
    {
      id: "progress",
      count: scored.length,
      summary: plural(scored.length, "scenario") + " with scores",
    },
    {
      id: "checkpoints",
      count: checkpoints.length,
      summary: plural(checkpoints.length, "checkpoint"),
    },
    {
      id: "settings",
      count: ctx.settingsChanged ? 1 : 0,
      summary: ctx.settingsChanged ? "changed from the defaults" : "defaults",
    },
    {
      id: "folder",
      count: ctx.folderName === undefined ? 0 : 1,
      summary: ctx.folderName === undefined ? "none remembered" : `folder "${ctx.folderName}"`,
    },
  ];
}

/** Resets the chosen categories (all of them for "Reset everything"). */
export async function resetData(
  storage: StoragePort,
  categories: readonly DataCategory[],
  actions: DataActions,
): Promise<void> {
  const has = (c: DataCategory): boolean => categories.includes(c);
  if (has("scenarios")) {
    await storage.deleteImage(BROWSER_FOLDERS_KEY);
    await loadBrowserFolders(storage);
  }
  if (has("progress") || has("checkpoints")) {
    for (const [id, p] of await allProgress(storage)) {
      let next = p;
      if (has("progress")) next = resetScores(next);
      if (has("checkpoints")) next = clearCheckpoint(next);
      const key = `${PROGRESS_PREFIX}${id}`;
      if (JSON.stringify(next) === JSON.stringify(emptyProgress())) await storage.deleteImage(key);
      else
        await storage.putImage(key, new Blob([JSON.stringify(next)], { type: "application/json" }));
    }
  }
  if (has("settings")) await actions.resetSettings();
  if (has("folder")) await actions.forgetFolder();
}
