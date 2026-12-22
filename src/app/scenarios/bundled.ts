import { summarizeScenario, type ScenarioSource, type ScenarioSummary } from "./analyze";

/**
 * Every JSON and `.scnr` file of a preset scenario folder, as text (`content/preset/<name>/**`).
 * Only presets are built in: your own scenarios are read from `content/user/` through the folder
 * you connect, or from this browser (SCR-050).
 */
const TEXT_FILES = import.meta.glob<string>("../../../content/preset/*/**/*.{json,scnr}", {
  eager: true,
  import: "default",
  query: "?raw",
});

/** GLB and picture files of every preset, as data URLs. */
const GLB_FILES = import.meta.glob<string>(
  "../../../content/preset/*/**/*.{glb,svg,png,jpg,jpeg}",
  {
    eager: true,
    import: "default",
    query: "?inline",
  },
);

const MARKER = "/content/";

/** A scenario folder: its id (`preset/<name>` or `user/<name>`) and its files by path. */
export interface ScenarioFolder {
  readonly id: string;
  /** Parsed JSON files (and the `.scnr`) by path in the folder (`lib/people-bank.json`). */
  readonly files: ReadonlyMap<string, unknown>;
  /** GLBs by path in the folder (`lib/assets/chair.glb`). */
  readonly assets: ReadonlyMap<string, Uint8Array>;
  /**
   * Files that are not valid JSON, as their raw text (SCR-131): the editor loads them as text and
   * the problem list names them, so they can be fixed and saved there.
   */
  readonly raw?: ReadonlyMap<string, string>;
}

/** `preset/<name>` and the path inside that folder. */
function split(path: string): { id: string; rel: string } {
  const parts = path.slice(path.indexOf(MARKER) + MARKER.length).split("/");
  return { id: parts.slice(0, 2).join("/"), rel: parts.slice(2).join("/") };
}

function decodeDataUrl(url: string): Uint8Array {
  const comma = url.indexOf(",");
  // Vite inlines an SVG percent-encoded, everything else as base64.
  if (!url.slice(0, comma).endsWith(";base64"))
    return new TextEncoder().encode(decodeURIComponent(url.slice(comma + 1)));
  const bin = atob(url.slice(comma + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/** Parses JSON text; undefined when it is not valid JSON. */
export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

let cache: ScenarioFolder[] | undefined;

/** The preset scenario folders under `content/preset/`, by id. */
export function bundledFolders(): ScenarioFolder[] {
  if (cache) return cache;
  const files = new Map<string, Map<string, unknown>>();
  for (const [path, text] of Object.entries(TEXT_FILES)) {
    const { id, rel } = split(path);
    const doc = parseJson(text);
    if (doc === undefined) continue;
    const folder = files.get(id) ?? new Map<string, unknown>();
    folder.set(rel, doc);
    files.set(id, folder);
  }
  const assets = new Map<string, Map<string, Uint8Array>>();
  for (const [path, url] of Object.entries(GLB_FILES)) {
    const { id, rel } = split(path);
    const folder = assets.get(id) ?? new Map<string, Uint8Array>();
    folder.set(rel, decodeDataUrl(url));
    assets.set(id, folder);
  }
  cache = [...files]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, docs]) => ({ id, files: docs, assets: assets.get(id) ?? new Map() }));
  return cache;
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
    raw: folder.raw ?? new Map(),
  });
}

/** All bundled rows (the presets). */
export function bundledSummaries(): ScenarioSummary[] {
  return bundledFolders().map(summarizeFolder);
}
