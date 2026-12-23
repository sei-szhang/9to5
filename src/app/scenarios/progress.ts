import type { StoragePort } from "../../core";
import { userRoot, type DirEntry } from "./user-folder";

/**
 * What a scenario remembers between plays (round-3 items 15 and 23, issue #98): the best PP of
 * each variant and when it was reached and the scenario's EP bank (all variants together) with what each
 * variant's days have put into it (SCR-311). Runs are not saved (SCR-310). It is kept where the scenario's files are: in the connected
 * `content/user/<name>/.progress.json` for a scenario on disk, else in browser storage.
 */

export const PROGRESS_FILE = ".progress.json";

/**
 * The best PP of a variant and when it was reached (ISO date and time), with the furthest
 * in-game day (1 = Monday) any run of the variant has finished; 0 when unknown (older saves).
 */
export interface BestScore {
  readonly pp: number;
  readonly at: string;
  readonly day: number;
}

/** Variant id → 1-based day → EP. */
export type BankedDays = Readonly<Record<string, Readonly<Record<string, number>>>>;

/** Everything a scenario remembers between plays. */
export interface ScenarioProgress {
  readonly version: 1;
  /** EP banked across all variants. */
  readonly ep: number;
  readonly best: Readonly<Record<string, BestScore>>;
  /** The most EP banked for each day (1 = Monday) of each variant, over all runs (SCR-311). */
  readonly banked?: BankedDays;
  /** Ids of the collectibles ever found, in any run (SCR-1071). */
  readonly found?: readonly string[];
  /** When a run of the scenario last started (ISO time); absent when it was never played. */
  readonly lastPlayed?: string;
}

/** Nothing earned. */
export const emptyProgress = (): ScenarioProgress => ({ version: 1, ep: 0, best: {} });

/** The best scores of a progress file, leaving out entries that are not scores. */
function parseBest(
  raw: Readonly<Record<string, Partial<BestScore>>> | undefined,
): Record<string, BestScore> {
  const best: Record<string, BestScore> = {};
  for (const [k, v] of Object.entries(raw ?? {})) {
    if (typeof v.pp === "number" && typeof v.at === "string") {
      best[k] = { pp: v.pp, at: v.at, day: typeof v.day === "number" && v.day > 0 ? v.day : 0 };
    }
  }
  return best;
}

/** The banked days of a progress file, leaving out anything that is not an amount of EP. */
function parseBanked(raw: BankedDays | undefined): BankedDays | undefined {
  const out: Record<string, Record<string, number>> = {};
  for (const [variant, days] of Object.entries(raw ?? {})) {
    const kept = Object.entries((days as Readonly<Record<string, number>> | null) ?? {}).filter(
      ([, ep]) => typeof ep === "number" && ep > 0,
    );
    if (kept.length > 0) out[variant] = Object.fromEntries(kept);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Reads progress text; anything unusable gives an empty progress. */
export function parseProgress(text: string | undefined): ScenarioProgress {
  if (!text) return emptyProgress();
  try {
    const d = JSON.parse(text) as Partial<ScenarioProgress> | null;
    if (d?.version !== 1) return emptyProgress();
    const best = parseBest(d.best);
    const banked = parseBanked(d.banked);
    const found = Array.isArray(d.found) ? d.found.filter((x) => typeof x === "string") : [];
    return {
      version: 1,
      ep: typeof d.ep === "number" && d.ep > 0 ? d.ep : 0,
      best,
      ...(banked ? { banked } : {}),
      ...(found.length > 0 ? { found } : {}),
      ...(typeof d.lastPlayed === "string" && d.lastPlayed ? { lastPlayed: d.lastPlayed } : {}),
    };
  } catch {
    return emptyProgress();
  }
}

/** The EP already banked for a variant's day (1 = Monday). */
export function bankedOn(p: ScenarioProgress, variant: string, day: number): number {
  return p.banked?.[variant]?.[String(day)] ?? 0;
}

/**
 * A day ended: banks the part of `dayEp` above what this variant's day has banked before, in any
 * run (SCR-311), and raises the variant's best PP when `pp` (the run's PP so far) beats it.
 */
export function recordDay(
  p: ScenarioProgress,
  day: {
    readonly variant: string;
    readonly pp: number;
    /** EP earned during the day that just ended. */
    readonly dayEp: number;
    readonly at: string;
    /** The 1-based in-game day that just ended (1 = Monday). */
    readonly day: number;
  },
): ScenarioProgress {
  const old = p.best[day.variant];
  const reached = Math.max(old?.day ?? 0, day.day);
  const better = !old || day.pp > old.pp;
  const entry: BestScore = better
    ? { pp: day.pp, at: day.at, day: reached }
    : { ...old, day: reached };
  const next = { ...p, best: { ...p.best, [day.variant]: entry } };
  const before = bankedOn(p, day.variant, day.day);
  if (day.dayEp <= before) return next;
  const days = { ...p.banked?.[day.variant], [String(day.day)]: day.dayEp };
  return {
    ...next,
    ep: p.ep + day.dayEp - before,
    banked: { ...p.banked, [day.variant]: days },
  };
}

/** A collectible was found for the first time. */
export function recordFound(p: ScenarioProgress, id: string): ScenarioProgress {
  return p.found?.includes(id) ? p : { ...p, found: [...(p.found ?? []), id] };
}

/** Forgets every collectible found. */
export function resetFound(p: ScenarioProgress): ScenarioProgress {
  const { found: _dropped, ...rest } = p;
  return rest;
}

/** The scenario's EP, every variant's best PP and furthest day and what was found, back to nothing. */
export function resetScores(p: ScenarioProgress): ScenarioProgress {
  return { ...resetFound(resetEp(p)), best: {} };
}

/** The EP bank back to zero, so every day can be banked again; best PP and days stay. */
export function resetEp(p: ScenarioProgress): ScenarioProgress {
  const { banked: _dropped, ...rest } = p;
  return { ...rest, ep: 0 };
}

/** Every variant's best PP back to zero (and its furthest day); the EP bank stays. */
export function resetPp(p: ScenarioProgress): ScenarioProgress {
  return { ...p, best: {} };
}

/** A run started at `at` (ISO time): the scenario's last played time (round-3c, SCR-150). */
export function markPlayed(p: ScenarioProgress, at: string): ScenarioProgress {
  return { ...p, lastPlayed: at };
}

/** Key prefix of a scenario's progress in the blob store. */
export const PROGRESS_PREFIX = "progress:";
const key = (id: string): string => `${PROGRESS_PREFIX}${id}`;

/** Where progress of scenario `id` is kept: the folder on disk, or this browser. */
async function onDisk(id: string): Promise<{ root: DirEntry; name: string } | undefined> {
  const root = userRoot();
  if (!root || !id.startsWith("user/")) return undefined;
  const name = id.slice("user/".length);
  try {
    await root.getDirectoryHandle(name);
    return { root, name };
  } catch {
    return undefined;
  }
}

/** Reads the progress of scenario `id` (empty when none was saved or storage fails). */
export async function loadProgress(storage: StoragePort, id: string): Promise<ScenarioProgress> {
  try {
    const disk = await onDisk(id);
    if (disk) {
      const dir = await disk.root.getDirectoryHandle(disk.name);
      try {
        const file = await (await dir.getFileHandle(PROGRESS_FILE)).getFile();
        return parseProgress(await file.text());
      } catch {
        return emptyProgress();
      }
    }
    return parseProgress(await (await storage.getImage(key(id)))?.text());
  } catch {
    return emptyProgress();
  }
}

/** Saves progress; returns false when nothing could be written (the play goes on without it). */
export async function saveProgress(
  storage: StoragePort,
  id: string,
  p: ScenarioProgress,
): Promise<boolean> {
  const text = JSON.stringify(p);
  try {
    const disk = await onDisk(id);
    if (disk) {
      const dir = await disk.root.getDirectoryHandle(disk.name);
      const out = await (await dir.getFileHandle(PROGRESS_FILE, { create: true })).createWritable();
      await out.write(text);
      await out.close();
      return true;
    }
    await storage.putImage(key(id), new Blob([text], { type: "application/json" }));
    return true;
  } catch {
    return false;
  }
}

/** Reads, changes and saves progress in one step; returns the new progress. */
export async function updateProgress(
  storage: StoragePort,
  id: string,
  change: (p: ScenarioProgress) => ScenarioProgress,
): Promise<{ readonly progress: ScenarioProgress; readonly saved: boolean }> {
  const progress = change(await loadProgress(storage, id));
  return { progress, saved: await saveProgress(storage, id, progress) };
}

/**
 * Removes the run checkpoints that older versions left in browser storage (SCR-310), and the
 * whole record when nothing else is in it. Files on disk drop theirs the next time they are saved.
 */
export async function dropOldCheckpoints(storage: StoragePort): Promise<void> {
  for (const k of await storage.listImageKeys()) {
    if (!k.startsWith(PROGRESS_PREFIX)) continue;
    const text = await (await storage.getImage(k))?.text();
    if (!text?.includes('"checkpoint":')) continue;
    const next = JSON.stringify(parseProgress(text));
    if (next === JSON.stringify(emptyProgress())) await storage.deleteImage(k);
    else await storage.putImage(k, new Blob([next], { type: "application/json" }));
  }
}

/** Picks a variant at random for "Random variant" (`rnd` is 0 to 1, from the browser's crypto). */
export function randomVariant(
  ids: readonly string[],
  rnd: () => number = () => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32,
): string | undefined {
  return ids[Math.floor(rnd() * ids.length)];
}
