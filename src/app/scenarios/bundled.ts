import { summarizeScenario, type ScenarioSource, type ScenarioSummary } from "./analyze";

/** Every JSON file one level inside a scenario folder (`content/<preset|user>/<name>/*.json`). */
const JSON_FILES = import.meta.glob<unknown>("../../../content/*/*/*.json", {
  eager: true,
  import: "default",
});

/** Furnishing GLBs of every scenario, as data URLs. */
const GLB_FILES = import.meta.glob<string>("../../../content/*/*/furnishing-assets/*.glb", {
  eager: true,
  import: "default",
  query: "?inline",
});

const MARKER = "/content/";

/** A scenario folder: its id (`preset/<name>` or `user/<name>`) and its parsed JSON files by name. */
export interface ScenarioFolder {
  readonly id: string;
  readonly files: ReadonlyMap<string, unknown>;
  /** GLBs by path relative to the folder (`furnishing-assets/chair.glb`). */
  readonly assets: ReadonlyMap<string, Uint8Array>;
}

function split(path: string): { dir: string; name: string; rel: string } {
  const rel = path.slice(path.indexOf(MARKER) + MARKER.length);
  const slash = rel.lastIndexOf("/");
  return { dir: slash < 0 ? "" : rel.slice(0, slash), name: rel.slice(slash + 1), rel };
}

function decodeDataUrl(url: string): Uint8Array {
  const bin = atob(url.slice(url.indexOf(",") + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/** The scenario folders under `content/preset/` and `content/user/`, by id (`user/` is gitignored). */
export function bundledFolders(): ScenarioFolder[] {
  const files = new Map<string, Map<string, unknown>>();
  for (const [path, doc] of Object.entries(JSON_FILES)) {
    const { dir, name } = split(path);
    const folder = files.get(dir) ?? new Map<string, unknown>();
    folder.set(name, doc);
    files.set(dir, folder);
  }
  return [...files]
    .filter(([id]) => sourceOf(id) !== undefined)
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([id, docs]) => ({ id, files: docs, assets: assetsOf(id) }));
}

const rank = (id: string): number => (id.startsWith("preset/") ? 0 : 1);

function assetsOf(id: string): Map<string, Uint8Array> {
  const out = new Map<string, Uint8Array>();
  for (const [path, url] of Object.entries(GLB_FILES)) {
    const { dir, name } = split(path);
    if (dir === `${id}/furnishing-assets`) out.set(`furnishing-assets/${name}`, decodeDataUrl(url));
  }
  return out;
}

/** One bundled scenario folder by id, or undefined. */
export function bundledFolder(id: string): ScenarioFolder | undefined {
  return bundledFolders().find((f) => f.id === id);
}

/** Where a folder came from: `content/preset/` ships with the game, `content/user/` is yours. */
export function sourceOf(id: string): ScenarioSource | undefined {
  if (id.startsWith("preset/")) return "preset";
  if (id.startsWith("user/")) return "user";
  return undefined;
}

/** Summary row of a folder. */
export function summarizeFolder(folder: ScenarioFolder): ScenarioSummary {
  return summarizeScenario({
    id: folder.id,
    source: sourceOf(folder.id) ?? "user",
    files: folder.files,
  });
}

/** All bundled rows: presets, then the player's own. */
export function bundledSummaries(): ScenarioSummary[] {
  return bundledFolders().map(summarizeFolder);
}
