import { PERF_KEY } from "../play/perf-store";
import type { StoragePort } from "../../core";
import { BROWSER_FOLDERS_KEY, loadBrowserFolders } from "./browser";
import {
  emptyProgress,
  parseProgress,
  PROGRESS_PREFIX,
  resetScores,
  type WorldProgress,
} from "./progress";

/**
 * The data this browser caches for 9to5 (round-3b item 19): what Settings → Data lists and resets.
 * Files on disk (a connected `content/user/` folder and its `.progress.json` files) are never
 * touched; the World Inspector manages those.
 */
export type DataCategory = "worlds" | "progress" | "settings" | "folder";

/** The categories in the order the Data tab shows them. */
export const DATA_CATEGORIES: readonly DataCategory[] = [
  "worlds",
  "progress",
  "settings",
  "folder",
];

/** What a category is called and holds. */
export const DATA_LABELS: Readonly<Record<DataCategory, { label: string; what: string }>> = {
  worlds: { label: "Worlds", what: "Worlds saved, created or imported in this browser" },
  progress: {
    label: "EP and PP progress",
    what: "EP banks, perks and best PP of browser-stored worlds",
  },
  settings: { label: "Settings", what: "LLM API, sound and saved data" },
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

/** Every stored progress record, by world id. */
async function allProgress(storage: StoragePort): Promise<Map<string, WorldProgress>> {
  const out = new Map<string, WorldProgress>();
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
  let worlds: number;
  try {
    const doc: unknown = JSON.parse(
      (await (await storage.getImage(BROWSER_FOLDERS_KEY))?.text()) ?? "{}",
    );
    worlds = typeof doc === "object" && doc !== null ? Object.keys(doc).length : 0;
  } catch {
    worlds = 0;
  }
  const progress = await allProgress(storage);
  const scored = [...progress.values()].filter(
    (p) => p.ep > 0 || Object.keys(p.best).length > 0 || (p.found?.length ?? 0) > 0,
  );
  return [
    { id: "worlds", count: worlds, summary: plural(worlds, "world") },
    {
      id: "progress",
      count: scored.length,
      summary: plural(scored.length, "world") + " with scores",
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

/**
 * "Reset everything": nothing this browser kept stays, whatever it is called, so the next load is
 * a first run. The caller reloads the page, which drops what is still in memory.
 */
export async function resetEverything(
  storage: StoragePort,
  actions: { readonly forgetFolder: () => Promise<void>; readonly clearPage: () => void },
): Promise<void> {
  await actions.forgetFolder();
  await storage.clear();
  actions.clearPage();
}

/** Resets the chosen categories. */
export async function resetData(
  storage: StoragePort,
  categories: readonly DataCategory[],
  actions: DataActions,
): Promise<void> {
  const has = (c: DataCategory): boolean => categories.includes(c);
  if (has("worlds")) {
    await storage.deleteImage(BROWSER_FOLDERS_KEY);
    await loadBrowserFolders(storage);
  }
  if (has("progress")) {
    for (const [id, p] of await allProgress(storage)) {
      const next = JSON.stringify(resetScores(p));
      const key = `${PROGRESS_PREFIX}${id}`;
      if (next === JSON.stringify(emptyProgress())) await storage.deleteImage(key);
      else await storage.putImage(key, new Blob([next], { type: "application/json" }));
    }
  }
  if (has("settings")) {
    await actions.resetSettings();
    // What was measured on this device goes with its settings.
    await storage.deleteImage(PERF_KEY);
  }
  if (has("folder")) await actions.forgetFolder();
}
