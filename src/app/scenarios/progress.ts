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
  /** The names of the perks the best PP was scored with (SCR-1300); absent without any. */
  readonly perks?: readonly string[];
  /** The player's name in the run with the best PP (SCR-1420); absent in older saves. */
  readonly character?: string;
}

/** Variant id → 1-based day → EP. */
export type BankedDays = Readonly<Record<string, Readonly<Record<string, number>>>>;

/** The perks of a scenario: what was paid for each one owned, and the ones equipped. */
export interface PerkRecord {
  readonly owned: Readonly<Record<string, number>>;
  readonly equipped: readonly string[];
}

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
  /** Variants whose week has been finished without auto play, by id (SCR-1511). */
  readonly beaten?: readonly string[];
  /** The perks bought and equipped (SCR-1291). */
  readonly perks?: PerkRecord | undefined;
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
      const day = typeof v.day === "number" && v.day > 0 ? v.day : 0;
      const names = Array.isArray(v.perks) ? v.perks.filter((n) => typeof n === "string") : [];
      const who = typeof v.character === "string" && v.character ? v.character : undefined;
      best[k] = {
        pp: v.pp,
        at: v.at,
        day,
        ...(names.length > 0 ? { perks: names } : {}),
        ...(who !== undefined ? { character: who } : {}),
      };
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

/** The perks of a progress file; undefined when none are owned. */
function parsePerks(raw: Partial<PerkRecord> | undefined): PerkRecord | undefined {
  const owned = Object.fromEntries(
    Object.entries(raw?.owned ?? {}).filter(([, paid]) => typeof paid === "number" && paid >= 0),
  );
  if (Object.keys(owned).length === 0) return undefined;
  const equipped = Array.isArray(raw?.equipped) ? raw.equipped.filter((id) => id in owned) : [];
  return { owned, equipped };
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
    const perks = parsePerks(d.perks);
    const beaten = Array.isArray(d.beaten) ? d.beaten.filter((x) => typeof x === "string") : [];
    return {
      version: 1,
      ...(perks ? { perks } : {}),
      ep: typeof d.ep === "number" && d.ep > 0 ? d.ep : 0,
      best,
      ...(banked ? { banked } : {}),
      ...(found.length > 0 ? { found } : {}),
      ...(beaten.length > 0 ? { beaten } : {}),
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
    /** The names of the run's perks. */
    readonly perks?: readonly string[];
    /** The most EP the pool holds ({@link capEp}); no limit when unset. */
    readonly cap?: number | undefined;
    /** The player's name in the run. */
    readonly character?: string;
  },
): ScenarioProgress {
  const old = p.best[day.variant];
  const reached = Math.max(old?.day ?? 0, day.day);
  const better = !old || day.pp > old.pp;
  const entry: BestScore = better
    ? {
        pp: day.pp,
        at: day.at,
        day: reached,
        ...(day.perks?.length ? { perks: day.perks } : {}),
        ...(day.character ? { character: day.character } : {}),
      }
    : { ...old, day: reached };
  const next = { ...p, best: { ...p.best, [day.variant]: entry } };
  const before = bankedOn(p, day.variant, day.day);
  const added = Math.min(day.dayEp - before, room(p, day.cap));
  if (added <= 0) return next;
  // Only what went in counts as banked, so a cap raised by a new perk can still be reached.
  const days = { ...p.banked?.[day.variant], [String(day.day)]: before + added };
  return { ...next, ep: p.ep + added, banked: { ...p.banked, [day.variant]: days } };
}

/** The EP the pool can still take under `cap`, spent and unspent together. */
function room(p: ScenarioProgress, cap: number | undefined): number {
  if (cap === undefined) return Infinity;
  const spent = Object.values(p.perks?.owned ?? {}).reduce((sum, paid) => sum + paid, 0);
  return Math.max(0, cap - spent - p.ep);
}

/** Brings a pool that is above `cap` down to it: the unspent EP gives way. */
export function capEp(p: ScenarioProgress, cap: number | undefined): ScenarioProgress {
  if (cap === undefined) return p;
  const spent = Object.values(p.perks?.owned ?? {}).reduce((sum, paid) => sum + paid, 0);
  const ep = Math.min(p.ep, Math.max(0, cap - spent));
  return ep === p.ep ? p : { ...p, ep };
}

/** A finished week: banks the part of its bonus above the variant's earlier best (SCR-1291). */
export function recordBonus(
  p: ScenarioProgress,
  variant: string,
  bonus: number,
  cap?: number,
): ScenarioProgress {
  return recordExtra(p, variant, BONUS_KEY, bonus, cap);
}

/**
 * The extra EP an ending's multiplier gives a finished week: banks the part above the most this
 * variant's endings have given before (SCR-1510).
 */
export function recordEnding(
  p: ScenarioProgress,
  variant: string,
  extra: number,
  cap?: number,
): ScenarioProgress {
  return recordExtra(p, variant, ENDING_KEY, extra, cap);
}

/** EP that is not a day's, kept beside the days under its own key. */
function recordExtra(
  p: ScenarioProgress,
  variant: string,
  key: string,
  amount: number,
  cap: number | undefined,
): ScenarioProgress {
  const before = p.banked?.[variant]?.[key] ?? 0;
  const added = Math.min(amount - before, room(p, cap));
  if (added <= 0) return p;
  const banked = { ...p.banked?.[variant], [key]: before + added };
  return { ...p, ep: p.ep + added, banked: { ...p.banked, [variant]: banked } };
}

const BONUS_KEY = "bonus";
const ENDING_KEY = "ending";

/** The finish bonus already banked for a variant. */
export function bonusOn(p: ScenarioProgress, variant: string): number {
  return p.banked?.[variant]?.[BONUS_KEY] ?? 0;
}

/** The ending multiplier's EP already banked for a variant. */
export function endingOn(p: ScenarioProgress, variant: string): number {
  return p.banked?.[variant]?.[ENDING_KEY] ?? 0;
}

/** A variant's week was finished without auto play: variants that require it open (SCR-1511). */
export function recordBeaten(p: ScenarioProgress, variant: string): ScenarioProgress {
  return p.beaten?.includes(variant) ? p : { ...p, beaten: [...(p.beaten ?? []), variant] };
}

/** Whether a variant that requires `requires` can be started. */
export function isUnlocked(p: ScenarioProgress, requires: string | undefined): boolean {
  return requires === undefined || (p.beaten?.includes(requires) ?? false);
}

/** The ids of the perks owned. */
export function ownedPerks(p: ScenarioProgress): ReadonlySet<string> {
  return new Set(Object.keys(p.perks?.owned ?? {}));
}

/** Buys a perk with banked EP; nothing changes when it is owned or too dear. */
export function buyPerk(p: ScenarioProgress, id: string, cost: number): ScenarioProgress {
  if (ownedPerks(p).has(id) || p.ep < cost) return p;
  return {
    ...p,
    ep: p.ep - cost,
    perks: {
      owned: { ...p.perks?.owned, [id]: cost },
      equipped: p.perks?.equipped ?? [],
    },
  };
}

/** Gives a perk back for what was paid; it is unequipped. */
export function refundPerk(p: ScenarioProgress, id: string): ScenarioProgress {
  const paid = p.perks?.owned[id];
  if (paid === undefined) return p;
  const { [id]: _dropped, ...owned } = p.perks?.owned ?? {};
  const { perks: _old, ...rest } = p;
  const equipped = (p.perks?.equipped ?? []).filter((x) => x !== id);
  return {
    ...rest,
    ep: p.ep + paid,
    ...(Object.keys(owned).length > 0 ? { perks: { owned, equipped } } : {}),
  };
}

/**
 * Buys every offered perk not yet owned, when the unspent EP covers them all; otherwise unchanged
 * (SCR-1401).
 */
export function buyAllPerks(
  p: ScenarioProgress,
  offered: readonly { readonly id: string; readonly cost: number }[],
): ScenarioProgress {
  if (!canBuyAll(p, offered)) return p;
  return offered.reduce((next, perk) => buyPerk(next, perk.id, perk.cost), p);
}

/** Some offered perk is not owned, and the unspent EP covers all of them. */
export function canBuyAll(
  p: ScenarioProgress,
  offered: readonly { readonly id: string; readonly cost: number }[],
): boolean {
  const missing = offered.filter((perk) => p.perks?.owned[perk.id] === undefined);
  return missing.length > 0 && missing.reduce((sum, perk) => sum + perk.cost, 0) <= p.ep;
}

/** Gives every perk back. */
export function refundAllPerks(p: ScenarioProgress): ScenarioProgress {
  return Object.keys(p.perks?.owned ?? {}).reduce(refundPerk, p);
}

/** Equips an owned perk in place of any in `tierPeers`, or takes it off when it is on. */
export function toggleEquip(
  p: ScenarioProgress,
  id: string,
  tierPeers: readonly string[],
): ScenarioProgress {
  if (!p.perks || !(id in p.perks.owned)) return p;
  const on = p.perks.equipped.includes(id);
  const others = p.perks.equipped.filter((x) => x !== id && !tierPeers.includes(x));
  return { ...p, perks: { ...p.perks, equipped: on ? others : [...others, id] } };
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
  const { perks: _dropped, beaten: _beaten, ...rest } = resetFound(resetEp(p));
  return { ...rest, best: {} };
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
