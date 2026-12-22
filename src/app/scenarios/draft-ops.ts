import { compileBlueprint, validateBlueprintText } from "../../plan";
import type { AppServices } from "../composition-root";
import { checkJson } from "../plans/JsonEditor";
import { saveSpec } from "../plans/spec-store";
import type { ScenarioSummary } from "./analyze";
import { loadBrowserFolders } from "./browser";
import type { ScenarioFolder } from "./bundled";
import { applyRefresh, missingOnDisk, refreshConflicts, type Refreshed } from "./refresh";
import { referenceCheck } from "./references";
import { linkNewFiles } from "./slots";
import { saveFolder, savedNote, textsOfFolder } from "./store";
import { refreshUserFolder } from "./user-folder";
import { folderById } from "./useScenarios";

type Texts = ReadonlyMap<string, string>;

/** What a save or refresh works on: the editor's texts, the saved baseline and the added GLBs. */
export interface DraftState {
  readonly services: AppServices;
  readonly row: ScenarioSummary;
  readonly folder: ScenarioFolder | undefined;
  readonly metaFile: string;
  readonly texts: Texts;
  readonly baseline: Texts;
  /** GLBs added in the editor by path, and which of them are saved already. */
  readonly added: ReadonlyMap<string, Uint8Array>;
  readonly savedAdded: ReadonlySet<string>;
}

/** How a save went: stopped (with the note and any broken links), or done. */
export type SaveOutcome =
  | { readonly saved: false; readonly note: string; readonly problems: readonly string[] }
  | {
      readonly saved: true;
      readonly note: string;
      readonly changed: ReadonlyMap<string, string>;
      readonly assetNames: readonly string[];
      /** Not broken, but worth a look (SCR-332). */
      readonly warnings: readonly string[];
    };

/** The dirty files' texts, or a message naming the first one that is not valid JSON. */
export function syntaxChecked(
  texts: Texts,
  names: readonly string[],
): Map<string, string> | string {
  const out = new Map<string, string>();
  for (const n of names) {
    const text = texts.get(n);
    if (text === undefined) continue;
    const verdict = checkJson(text);
    if (!verdict.ok) return `Not saved: ${n} is not valid JSON. ${verdict.message}`;
    out.set(n, text);
  }
  return out;
}

/** Saves an edited floor plan kept in this browser (the plan must be playable). */
async function saveBrowserPlan(services: AppServices, text: string): Promise<string> {
  const check = validateBlueprintText(text);
  if (!check.plan || !check.playable) {
    return "Not saved: fix the floor plan's errors first (Validate JSON lists them).";
  }
  const spec = compileBlueprint(check.plan, {
    now: new Date().toISOString(),
    appVersion: __APP_VERSION__,
  });
  await saveSpec(services.storage, spec, text);
  return `Saved "${spec.name}" in this browser.`;
}

/** Now as an ISO timestamp, written into `modified` of a `.scnr` text when it parses. */
function withModified(text: string): string {
  try {
    const doc = JSON.parse(text) as Record<string, unknown>;
    return JSON.stringify({ ...doc, modified: new Date().toISOString() }, null, 2);
  } catch {
    return text;
  }
}

/**
 * Names the files new in this save in the scenario, so they become part of it (SCR-471), and
 * stamps the `.scnr`. Returns the files that cannot be named yet.
 */
function nameNewFiles(s: DraftState, changed: Map<string, string>): readonly string[] {
  const disk = new Map([...s.baseline, ...changed]);
  for (const n of [s.metaFile, "cfg/variants.json", "cfg/avatars.json"]) {
    const text = s.texts.get(n);
    if (text !== undefined) disk.set(n, text);
  }
  const linked = linkNewFiles(disk, [...changed.keys()], s.metaFile);
  for (const [n, text] of linked.changed) changed.set(n, text);
  const meta = changed.get(s.metaFile);
  if (meta !== undefined) changed.set(s.metaFile, withModified(meta));
  return linked.unnamed;
}

/**
 * Saves the dirty files among `dirty` (SCR-103). Every file must be valid JSON, and the scenario as
 * it will be on disk must have no broken link: a missing file, an id no bank holds, a room the
 * blueprint lacks or a GLB that is not there. Otherwise nothing is written.
 */
export async function saveDraft(
  s: DraftState,
  dirty: readonly string[],
): Promise<SaveOutcome | undefined> {
  const assetNames = dirty.filter((n) => s.added.has(n));
  const changed = syntaxChecked(
    s.texts,
    dirty.filter((n) => !s.added.has(n)),
  );
  if (typeof changed === "string") return { saved: false, note: changed, problems: [] };
  if (changed.size === 0 && assetNames.length === 0) return undefined;
  if (s.row.source === "saved") {
    const note = await saveBrowserPlan(s.services, changed.get("blueprint.json") ?? "");
    return note.startsWith("Saved")
      ? { saved: true, note, changed, assetNames, warnings: [] }
      : { saved: false, note, problems: [] };
  }
  const meta = s.texts.get(s.metaFile);
  if (meta !== undefined) changed.set(s.metaFile, meta);
  const unnamed = nameNewFiles(s, changed);
  const bins = new Map(assetNames.map((n) => [n, s.added.get(n) ?? new Uint8Array()] as const));
  const keptAssets = [...s.added].filter(([k]) => s.savedAdded.has(k));
  const { problems, warnings } = referenceCheck(
    new Map([...s.baseline, ...changed]),
    new Map([...(s.folder?.assets ?? []), ...keptAssets, ...bins]),
  );
  if (problems.length > 0) {
    const n = String(problems.length);
    return {
      saved: false,
      problems,
      note:
        `Not saved: ${n} broken link${problems.length === 1 ? "" : "s"} (listed below). ` +
        "Fix them, or use Save for the whole scenario to save related files together.",
    };
  }
  const where = await saveFolder(s.services.storage, s.row.id, changed, bins);
  const waiting =
    unnamed.length === 0
      ? ""
      : ` Not part of the scenario yet: ${unnamed.join(", ")}. It needs every required ` +
        "Library element and the Variants element.";
  return {
    saved: true,
    note: `${savedNote(where, s.row.id)}${waiting}`,
    changed,
    assetNames,
    warnings,
  };
}

/** The choice a person makes when a refresh finds the same files changed in two places. */
export type RefreshChoice = "mine" | "disk" | "cancel";

/** How a refresh went: the merged editor state, or only a note (cancelled). */
export type RefreshOutcome =
  | { readonly merged: false; readonly note: string }
  | {
      readonly merged: true;
      readonly note: string;
      readonly next: Refreshed;
      /** Added GLBs that the saved folder has now. */
      readonly nowSaved: readonly string[];
    };

/**
 * Reads the saved files again (SCR-101). Files edited in the editor that also changed on disk need
 * a choice (`ask`); files deleted on disk stay in the editor, unsaved, so Save writes them again.
 */
export async function refreshDraft(
  s: DraftState,
  ask: (conflicts: readonly string[]) => Promise<RefreshChoice>,
): Promise<RefreshOutcome> {
  await loadBrowserFolders(s.services.storage);
  await refreshUserFolder();
  const fresh = folderById(s.row.id);
  const disk = fresh ? textsOfFolder(fresh) : new Map<string, string>();
  const conflicts = refreshConflicts(s.baseline, s.texts, disk);
  let choice: "mine" | "disk" = "disk";
  if (conflicts.length > 0) {
    const picked = await ask(conflicts);
    if (picked === "cancel") return { merged: false, note: "Refresh cancelled; nothing changed." };
    choice = picked;
  }
  const next = applyRefresh(s.baseline, s.texts, disk, choice);
  const gone = missingOnDisk(next.texts, disk);
  const where = fresh ? "the saved files" : "storage (the scenario is not saved anywhere now)";
  const decided =
    conflicts.length === 0
      ? ""
      : choice === "mine"
        ? " Your edits were kept."
        : " The saved files replaced your edits.";
  const lost =
    gone.length === 0
      ? ""
      : ` ${String(gone.length)} file${gone.length === 1 ? " is" : "s are"} not saved any more ` +
        `(${gone.join(", ")}); Save writes ${gone.length === 1 ? "it" : "them"} again.`;
  return {
    merged: true,
    next,
    note: `Refreshed from ${where}.${decided}${lost}`,
    nowSaved: [...s.added.keys()].filter((n) => fresh?.assets.has(n)),
  };
}
