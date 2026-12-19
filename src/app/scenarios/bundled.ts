import { PRESETS } from "../play/building-catalog";
import {
  prettyName,
  summarizeScenario,
  type ScenarioSource,
  type ScenarioSummary,
} from "./analyze";

/** Every JSON file under `content/` (presets included), embedded in the single HTML file. */
const JSON_FILES = import.meta.glob<unknown>("../../../content/**/*.json", {
  eager: true,
  import: "default",
});

/** Furnishing GLBs of every scenario, as data URLs. */
const GLB_FILES = import.meta.glob<string>("../../../content/**/furnishing-assets/*.glb", {
  eager: true,
  import: "default",
  query: "?inline",
});

const MARKER = "/content/";

/** A scenario folder: its id (path under `content/`) and its parsed JSON files by name. */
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

/** The scenario folders under `content/` (not the presets), by id; `user/<name>` is gitignored. */
export function bundledFolders(): ScenarioFolder[] {
  const files = new Map<string, Map<string, unknown>>();
  for (const [path, doc] of Object.entries(JSON_FILES)) {
    const { dir, name } = split(path);
    if (dir === "" || dir === "presets") continue;
    const folder = files.get(dir) ?? new Map<string, unknown>();
    folder.set(name, doc);
    files.set(dir, folder);
  }
  return [...files]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, docs]) => ({ id, files: docs, assets: assetsOf(id) }));
}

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

/** Where a bundled folder came from: `content/user/` is the player's own gitignored folder. */
export function sourceOf(id: string): ScenarioSource {
  return id.startsWith("user/") ? "user" : "demo";
}

/** Summary row of a folder (bundled or chosen). */
export function summarizeFolder(folder: ScenarioFolder, source: ScenarioSource): ScenarioSummary {
  return summarizeScenario({
    id: folder.id,
    name: prettyName(folder.id.replace(/^folder:/, "")),
    source,
    files: folder.files,
  });
}

/** The bundled presets as scenarios: each is a lone floor plan (a building), read-only. */
export function presetSummaries(): ScenarioSummary[] {
  return PRESETS.map((p) => {
    const base = summarizeScenario({
      id: p.id,
      name: p.name,
      description: p.description,
      source: "preset",
      files: new Map(),
    });
    const floorplan = {
      id: "floorplan",
      present: true,
      files: [{ name: p.file, present: true }],
    } as const;
    return {
      ...base,
      floors: p.floors,
      files: [p.file],
      elements: { ...base.elements, floorplan },
    };
  });
}

/** Raw JSON of a preset file for the read-only viewer. */
export function presetDocument(file: string): unknown {
  return Object.entries(JSON_FILES).find(([p]) => p.endsWith(`/presets/${file}`))?.[1];
}

/** All bundled rows: scenarios (demos, user) then presets. */
export function bundledSummaries(): ScenarioSummary[] {
  return [...bundledFolders().map((f) => summarizeFolder(f, sourceOf(f.id))), ...presetSummaries()];
}
