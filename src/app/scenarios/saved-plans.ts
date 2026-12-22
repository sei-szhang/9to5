import type { StoragePort } from "../../core";
import { BLUEPRINT_PROFILE_ID } from "../../plan";
import { packageName } from "../../workweek";
import { deleteSpec, loadSpecText } from "../plans/spec-store";
import { putBrowserFolder } from "./browser";
import { parseJson, type ScenarioFolder } from "./bundled";
import { BLUEPRINT_FILE, newMeta } from "./meta";
import { folderName, freeName } from "./names";

/** Set once the floor plans an older version listed on their own have been moved. */
export const PLANS_MOVED_KEY = "scenarios:plans-moved";

/** The same floor plan, however its text is laid out. */
const planKey = (doc: unknown): string => JSON.stringify(doc);

let moving: Promise<void> | undefined;

async function move(storage: StoragePort, folders: readonly ScenarioFolder[]): Promise<void> {
  if (await storage.getImage(PLANS_MOVED_KEY)) return;
  const taken = new Set(folders.map((f) => f.id));
  const known = new Set(
    folders.flatMap((f) =>
      [...f.files.values()]
        .filter((d) => (d as { format?: unknown } | null)?.format === "9to5-blueprint")
        .map(planKey),
    ),
  );
  for (const b of await storage.listBuildings()) {
    const spec = await storage.loadBuilding(b.id).catch(() => undefined);
    const text = await loadSpecText(storage, b.id);
    if (spec?.profileId !== BLUEPRINT_PROFILE_ID || text === undefined) continue;
    const doc = parseJson(text);
    // A plan some scenario already holds was only tested from it: nothing to keep.
    if (doc === undefined || !known.has(planKey(doc))) {
      const name = freeName(folderName(b.name), taken);
      const id = `user/${name}`;
      const today = new Date().toISOString().slice(0, 10);
      await putBrowserFolder(storage, id, {
        files: {
          [packageName(id)]: JSON.stringify(newMeta(b.name, today), null, 2),
          [BLUEPRINT_FILE]: text,
        },
        assets: {},
      });
      taken.add(id);
      if (doc !== undefined) known.add(planKey(doc));
    }
    await deleteSpec(storage, b.id);
  }
  await storage.putImage(PLANS_MOVED_KEY, new Blob(["1"], { type: "text/plain" }));
}

/**
 * Floor plans an older version kept on their own in this browser become ordinary scenarios, so
 * they behave like every other one (SCR-840). Runs once; a failure is tried again next time.
 */
export function moveSavedPlans(
  storage: StoragePort,
  folders: readonly ScenarioFolder[],
): Promise<void> {
  moving ??= move(storage, folders)
    .catch(() => undefined)
    .finally(() => {
      moving = undefined;
    });
  return moving;
}
