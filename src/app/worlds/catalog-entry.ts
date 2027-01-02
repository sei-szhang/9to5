/**
 * What the hosted page knows of a shipped world before downloading it (SCR-2550): its row, the
 * files the Play lobby reads, and each scenario's max PP. Runs at build time only.
 */
import { packageName, readPackage, scenarioMaxPp } from "../../workweek";
import type { Shelf, WorldSummary } from "./analyze";
import { worldClips, type WorldClip } from "./audio-library";
import { parseJson, summarize } from "./summary";

/** One world's part of the catalog. */
export interface CatalogEntry {
  readonly summary: WorldSummary;
  /** Paths of the files the lists read. */
  readonly light: readonly string[];
  readonly maxPp: Readonly<Record<string, number>>;
  /** The world's own sounds, for the Studio (SCR-2611). */
  readonly sounds: readonly WorldClip[];
}

/** The catalog entry of a world, from the text of its JSON files. */
export function catalogEntry(
  id: string,
  shelf: Shelf,
  texts: Readonly<Record<string, string>>,
  bytes: number,
): CatalogEntry {
  const files = new Map(Object.entries(texts).map(([k, v]) => [k, parseJson(v)]));
  const summary = summarize({ id, shelf, files, bytes });
  const own = packageName(id);
  const packageFile = files.has(own) ? own : [...files.keys()].find((f) => f.endsWith(".world"));
  const light = new Set<string>();
  const file = (name: string): unknown => files.get(name);
  const maxPp: Record<string, number> = {};
  const sounds = worldClips(files);
  if (packageFile === undefined) return { summary, light: [], maxPp, sounds };
  light.add(packageFile);
  const pkg = readPackage(packageFile, file(packageFile), (name) => {
    if (files.has(name)) light.add(name);
    return file(name);
  }).pkg;
  for (const scenario of pkg?.scenarios ?? []) {
    const perks = scenario.config.perks;
    if (perks !== undefined && files.has(perks)) light.add(perks);
    const max = pkg ? scenarioMaxPp(pkg, scenario, file) : undefined;
    if (max !== undefined) maxPp[scenario.id] = max;
  }
  return { summary, light: [...light], maxPp, sounds };
}
