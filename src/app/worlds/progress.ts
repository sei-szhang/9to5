import { signal } from "@preact/signals";
import type { StoragePort } from "../../core";
import { epCap, offeredPerks, tierOpen, type PerksConfig } from "../../workweek";
import { userRoot, type DirEntry } from "./user-folder";

/**
 * What a world remembers between plays (round-3 items 15 and 23, issue #98): the best PP of
 * each scenario and when it was reached and the world's EP bank (all scenarios together) with what each
 * scenario's days have put into it (SCR-311). Runs are not saved (SCR-310). It is kept where the world's files are: in the connected
 * `content/user/<name>/.progress.json` for a world on disk, else in browser storage.
 */

export const PROGRESS_FILE = ".progress.json";

/** Counts the saves, so that a list showing progress reads it again after a late one. */
export const progressSaved = signal(0);

/**
 * The best PP of a scenario and when it was reached (ISO date and time), with the furthest
 * in-game day (1 = Monday) any run of the scenario has finished; 0 when unknown (older saves).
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

/** Scenario id → 1-based day → EP. */
export type BankedDays = Readonly<Record<string, Readonly<Record<string, number>>>>;

/** The perks of a world: what was paid for each one owned, and the ones equipped. */
export interface PerkRecord {
  readonly owned: Readonly<Record<string, number>>;
  readonly equipped: readonly string[];
}

/** Everything a world remembers between plays. */
export interface WorldProgress {
  readonly version: 1;
  /** EP banked across all scenarios. */
  readonly ep: number;
  readonly best: Readonly<Record<string, BestScore>>;
  /** The most EP banked for each day (1 = Monday) of each scenario, over all runs (SCR-311). */
  readonly banked?: BankedDays;
  /** Ids of the collectibles ever found, in any run (SCR-1071). */
  readonly found?: readonly string[];
  /** Scenarios whose week has been finished without auto play, by id (SCR-1511). */
  readonly beaten?: readonly string[];
  /** The perks bought and equipped (SCR-1291). */
  readonly perks?: PerkRecord | undefined;
  /** When a run of the world last started (ISO time); absent when it was never played. */
  readonly lastPlayed?: string;
  /** Scenario id → real time spent playing it, in milliseconds. */
  readonly playedMs?: Readonly<Record<string, number>>;
  /** The first-play controls overlay has been dismissed in this world. */
  readonly controlsSeen?: true;
}

/** What the player has already been shown in the world. */
const seenFlags = (d: { readonly controlsSeen?: unknown }): Pick<WorldProgress, "controlsSeen"> =>
  d.controlsSeen === true ? { controlsSeen: true } : {};

/** Nothing earned. */
export const emptyProgress = (): WorldProgress => ({ version: 1, ep: 0, best: {} });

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
  for (const [scenario, days] of Object.entries(raw ?? {})) {
    const kept = Object.entries((days as Readonly<Record<string, number>> | null) ?? {}).filter(
      ([, ep]) => typeof ep === "number" && ep > 0,
    );
    if (kept.length > 0) out[scenario] = Object.fromEntries(kept);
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

/** The played times of a progress file, leaving out anything that is not a time. */
function playedOf(raw: unknown): { playedMs?: Record<string, number> } {
  const kept = Object.entries((raw ?? {}) as Record<string, unknown>).filter(
    (e): e is [string, number] => typeof e[1] === "number" && e[1] > 0,
  );
  return kept.length > 0 ? { playedMs: Object.fromEntries(kept) } : {};
}

/** `ms` more of real time spent playing a scenario. */
export function addPlayed(p: WorldProgress, scenario: string, ms: number): WorldProgress {
  if (!(ms > 0)) return p;
  const before = p.playedMs?.[scenario] ?? 0;
  return { ...p, playedMs: { ...p.playedMs, [scenario]: before + Math.round(ms) } };
}

/** The real time spent in a world, all scenarios together. */
export function totalPlayedMs(p: WorldProgress): number {
  return Object.values(p.playedMs ?? {}).reduce((sum, ms) => sum + ms, 0);
}

/** A played time as `5h39m`, `39m` under an hour, and a dash for none. */
export function playedText(ms: number): string {
  if (ms <= 0) return "–";
  const minutes = Math.floor(ms / 60_000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${String(h)}h${String(m).padStart(2, "0")}m` : `${String(m)}m`;
}

/** Reads progress text; anything unusable gives an empty progress. */
export function parseProgress(text: string | undefined): WorldProgress {
  if (!text) return emptyProgress();
  try {
    const d = JSON.parse(text) as Partial<WorldProgress> | null;
    if (d?.version !== 1) return emptyProgress();
    const best = parseBest(d.best);
    const banked = parseBanked(d.banked);
    const found = Array.isArray(d.found) ? d.found.filter((x) => typeof x === "string") : [];
    const perks = parsePerks(d.perks);
    const beaten = Array.isArray(d.beaten) ? d.beaten.filter((x) => typeof x === "string") : [];
    return {
      version: 1,
      ...playedOf(d.playedMs),
      ...(perks ? { perks } : {}),
      ep: typeof d.ep === "number" && d.ep > 0 ? d.ep : 0,
      best,
      ...(banked ? { banked } : {}),
      ...(found.length > 0 ? { found } : {}),
      ...(beaten.length > 0 ? { beaten } : {}),
      ...(typeof d.lastPlayed === "string" && d.lastPlayed ? { lastPlayed: d.lastPlayed } : {}),
      ...seenFlags(d),
    };
  } catch {
    return emptyProgress();
  }
}

/** The EP already banked for a scenario's day (1 = Monday). */
export function bankedOn(p: WorldProgress, scenario: string, day: number): number {
  return p.banked?.[scenario]?.[String(day)] ?? 0;
}

/**
 * A day ended: banks the part of `dayEp` above what this scenario's day has banked before, in any
 * run (SCR-311), and raises the scenario's best PP when `pp` (the run's PP so far) beats it.
 */
export function recordDay(
  p: WorldProgress,
  day: {
    readonly scenario: string;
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
    /** The run used a tester code: no best PP or furthest day is kept (SCR-1751). */
    readonly noRecord?: boolean | undefined;
  },
): WorldProgress {
  const old = p.best[day.scenario];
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
  const next = day.noRecord ? p : { ...p, best: { ...p.best, [day.scenario]: entry } };
  const before = bankedOn(p, day.scenario, day.day);
  const added = Math.min(day.dayEp - before, room(p, day.cap));
  if (added <= 0) return next;
  // Only what went in counts as banked, so a cap raised by a new perk can still be reached.
  const days = { ...p.banked?.[day.scenario], [String(day.day)]: before + added };
  return { ...next, ep: p.ep + added, banked: { ...p.banked, [day.scenario]: days } };
}

/** The EP the pool can still take under `cap`, spent and unspent together. */
function room(p: WorldProgress, cap: number | undefined): number {
  if (cap === undefined) return Infinity;
  const spent = Object.values(p.perks?.owned ?? {}).reduce((sum, paid) => sum + paid, 0);
  return Math.max(0, cap - spent - p.ep);
}

/**
 * A saved pool as the world sells perks now: what {@link reprice} gives back, then the pool held
 * to its limit. Untouched for a world where nobody enables perks.
 */
export function settlePool(p: WorldProgress, config: PerksConfig | undefined): WorldProgress {
  if (!config?.enabled) return p;
  return capEp(reprice(p, offeredPerks(config)), epCap(config));
}

/** Gives back every enabled perk the world no longer sells, such as a retired one (SCR-2370). */
function dropUnsold(p: WorldProgress, offered: readonly { readonly id: string }[]): WorldProgress {
  const sold = new Set(offered.map((o) => o.id));
  // Nothing listed means nothing is known about the world's perks, not that every one is gone.
  if (sold.size === 0) return p;
  return [...ownedPerks(p)].filter((id) => !sold.has(id)).reduce(refundPerk, p);
}

/**
 * Perks now priced below what was paid give the difference back, so that a perk moved to a
 * cheaper tier neither keeps the old price nor costs EP under the lower limit (SCR-1750). A perk
 * without every earlier tier of its theme is given back too (SCR-1961), and so is one no longer
 * offered (SCR-2370).
 */
export function reprice(
  p: WorldProgress,
  offered: readonly { readonly id: string; readonly cost: number }[],
): WorldProgress {
  const had = dropUnsold(p, offered);
  if (!had.perks) return had;
  const owned = { ...had.perks.owned };
  let back = 0;
  for (const { id, cost } of offered) {
    const paid = owned[id];
    if (paid === undefined || paid <= cost) continue;
    back += paid - cost;
    owned[id] = cost;
  }
  const priced = back === 0 ? had : { ...had, ep: had.ep + back, perks: { ...had.perks, owned } };
  return closeTiers(priced, offered);
}

/** Gives back every enabled perk that lacks a perk of an earlier tier in its theme. */
function closeTiers(p: WorldProgress, offered: readonly { readonly id: string }[]): WorldProgress {
  const open = ownedPerks(p);
  const shut = [...open].find((id) => !tierOpen(offered, open, id));
  return shut === undefined ? p : closeTiers(refundPerk(p, shut), offered);
}

/** Fills the pool to its limit (the tester code /epm). */
export function fillEp(p: WorldProgress, cap: number): WorldProgress {
  return { ...p, ep: p.ep + room(p, cap) };
}

/** The EP the world has earned that it still holds: unspent, and spent on perks. */
export function earnedEp(p: WorldProgress): number {
  return p.ep + Object.values(p.perks?.owned ?? {}).reduce((sum, paid) => sum + paid, 0);
}

/** Brings a pool that is above `cap` down to it: the unspent EP gives way. */
export function capEp(p: WorldProgress, cap: number | undefined): WorldProgress {
  if (cap === undefined) return p;
  const spent = Object.values(p.perks?.owned ?? {}).reduce((sum, paid) => sum + paid, 0);
  const ep = Math.min(p.ep, Math.max(0, cap - spent));
  return ep === p.ep ? p : { ...p, ep };
}

/** A finished week: banks the part of its bonus above the scenario's earlier best (SCR-1291). */
export function recordBonus(
  p: WorldProgress,
  scenario: string,
  bonus: number,
  cap?: number,
): WorldProgress {
  return recordExtra(p, scenario, BONUS_KEY, bonus, cap);
}

/**
 * The extra EP an ending's multiplier gives a finished week: banks the part above the most this
 * scenario's endings have given before (SCR-1510).
 */
export function recordEnding(
  p: WorldProgress,
  scenario: string,
  extra: number,
  cap?: number,
): WorldProgress {
  return recordExtra(p, scenario, ENDING_KEY, extra, cap);
}

/** EP that is not a day's, kept beside the days under its own key. */
function recordExtra(
  p: WorldProgress,
  scenario: string,
  key: string,
  amount: number,
  cap: number | undefined,
): WorldProgress {
  const before = p.banked?.[scenario]?.[key] ?? 0;
  const added = Math.min(amount - before, room(p, cap));
  if (added <= 0) return p;
  const banked = { ...p.banked?.[scenario], [key]: before + added };
  return { ...p, ep: p.ep + added, banked: { ...p.banked, [scenario]: banked } };
}

const BONUS_KEY = "bonus";
const ENDING_KEY = "ending";

/** The finish bonus already banked for a scenario. */
export function bonusOn(p: WorldProgress, scenario: string): number {
  return p.banked?.[scenario]?.[BONUS_KEY] ?? 0;
}

/** The ending multiplier's EP already banked for a scenario. */
export function endingOn(p: WorldProgress, scenario: string): number {
  return p.banked?.[scenario]?.[ENDING_KEY] ?? 0;
}

/** A scenario's week was finished without auto play: scenarios that require it open (SCR-1511). */
export function recordBeaten(p: WorldProgress, scenario: string): WorldProgress {
  return p.beaten?.includes(scenario) ? p : { ...p, beaten: [...(p.beaten ?? []), scenario] };
}

/** Whether a scenario that requires `requires` can be started. */
export function isUnlocked(p: WorldProgress, requires: string | undefined): boolean {
  return requires === undefined || (p.beaten?.includes(requires) ?? false);
}

/** The ids of the perks owned. */
export function ownedPerks(p: WorldProgress): ReadonlySet<string> {
  return new Set(Object.keys(p.perks?.owned ?? {}));
}

/**
 * True when the banked EP can enable a perk now, earlier tiers included, while a perk slot (one a
 * tier) stands empty: what the Play list marks on Customize (SCR-2363).
 */
export function perkWaiting(
  p: WorldProgress,
  offered: readonly { readonly id: string; readonly tier: number; readonly cost: number }[],
): boolean {
  const owned = ownedPerks(p);
  const equipped = new Set(p.perks?.equipped);
  const emptySlot = offered.some(
    (perk) => !offered.some((o) => o.tier === perk.tier && equipped.has(o.id)),
  );
  return (
    emptySlot &&
    offered.some((o) => !owned.has(o.id) && o.cost <= p.ep && tierOpen(offered, owned, o.id))
  );
}

/** Buys a perk with banked EP; nothing changes when it is owned or too dear. */
export function buyPerk(p: WorldProgress, id: string, cost: number): WorldProgress {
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
export function refundPerk(p: WorldProgress, id: string): WorldProgress {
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
  p: WorldProgress,
  offered: readonly { readonly id: string; readonly cost: number }[],
): WorldProgress {
  if (!canBuyAll(p, offered)) return p;
  return offered.reduce((next, perk) => buyPerk(next, perk.id, perk.cost), p);
}

/** Some offered perk is not owned, and the unspent EP covers all of them. */
export function canBuyAll(
  p: WorldProgress,
  offered: readonly { readonly id: string; readonly cost: number }[],
): boolean {
  const missing = offered.filter((perk) => p.perks?.owned[perk.id] === undefined);
  return missing.length > 0 && missing.reduce((sum, perk) => sum + perk.cost, 0) <= p.ep;
}

/** Gives every perk back. */
export function refundAllPerks(p: WorldProgress): WorldProgress {
  return Object.keys(p.perks?.owned ?? {}).reduce(refundPerk, p);
}

/** Equips an owned perk in place of any in `tierPeers`, or takes it off when it is on. */
export function toggleEquip(
  p: WorldProgress,
  id: string,
  tierPeers: readonly string[],
): WorldProgress {
  if (!p.perks || !(id in p.perks.owned)) return p;
  const on = p.perks.equipped.includes(id);
  const others = p.perks.equipped.filter((x) => x !== id && !tierPeers.includes(x));
  return { ...p, perks: { ...p.perks, equipped: on ? others : [...others, id] } };
}

/** A collectible was found for the first time. */
export function recordFound(p: WorldProgress, id: string): WorldProgress {
  return p.found?.includes(id) ? p : { ...p, found: [...(p.found ?? []), id] };
}

/** Forgets every collectible found. */
export function resetFound(p: WorldProgress): WorldProgress {
  const { found: _dropped, ...rest } = p;
  return rest;
}

/** The world's EP, every scenario's best PP and furthest day and what was found, back to nothing. */
export function resetScores(p: WorldProgress): WorldProgress {
  const { perks: _dropped, beaten: _beaten, ...rest } = resetFound(resetEp(p));
  return { ...rest, best: {} };
}

/** The EP bank back to zero, so every day can be banked again; best PP and days stay. */
export function resetEp(p: WorldProgress): WorldProgress {
  const { banked: _dropped, ...rest } = p;
  return { ...rest, ep: 0 };
}

/** Every scenario's best PP back to zero (and its furthest day); the EP bank stays. */
export function resetPp(p: WorldProgress): WorldProgress {
  return { ...p, best: {} };
}

/** A run started at `at` (ISO time): the world's last played time (round-3c, SCR-150). */
export function markPlayed(p: WorldProgress, at: string): WorldProgress {
  return { ...p, lastPlayed: at };
}

/** Key prefix of a world's progress in the blob store. */
export const PROGRESS_PREFIX = "progress:";
const key = (id: string): string => `${PROGRESS_PREFIX}${id}`;

/** Where progress of world `id` is kept: the folder on disk, or this browser. */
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

/** Reads the progress of world `id` (empty when none was saved or storage fails). */
export async function loadProgress(storage: StoragePort, id: string): Promise<WorldProgress> {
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
  p: WorldProgress,
): Promise<boolean> {
  const text = JSON.stringify(p);
  try {
    const disk = await onDisk(id);
    if (disk) {
      const dir = await disk.root.getDirectoryHandle(disk.name);
      const out = await (await dir.getFileHandle(PROGRESS_FILE, { create: true })).createWritable();
      await out.write(text);
      await out.close();
    } else {
      await storage.putImage(key(id), new Blob([text], { type: "application/json" }));
    }
    progressSaved.value = progressSaved.peek() + 1;
    return true;
  } catch {
    return false;
  }
}

/** Reads, changes and saves progress in one step; returns the new progress. */
export async function updateProgress(
  storage: StoragePort,
  id: string,
  change: (p: WorldProgress) => WorldProgress,
): Promise<{ readonly progress: WorldProgress; readonly saved: boolean }> {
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

/** Picks a scenario at random for "Random scenario" (`rnd` is 0 to 1, from the browser's crypto). */
export function randomScenario(
  ids: readonly string[],
  rnd: () => number = () => (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 2 ** 32,
): string | undefined {
  return ids[Math.floor(rnd() * ids.length)];
}
