/** The progress file in a world folder on disk. */
export const PROGRESS_FILE = ".progress.json";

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
type BankedDays = Readonly<Record<string, Readonly<Record<string, number>>>>;

/** The perks of a world: what was paid for each one owned, and the ones equipped. */
interface PerkRecord {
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
  /** Person ids ever networked, in any run (SCR-2670). */
  readonly networked?: readonly string[];
  /** Scenarios whose week has been finished without auto play, by id (SCR-1511). */
  readonly beaten?: readonly string[];
  /** The perks bought and equipped (SCR-1291). */
  readonly perks?: PerkRecord | undefined;
  /** When a run of the world last started (ISO time); absent when it was never played. */
  readonly lastPlayed?: string;
  /** Scenario id → real time spent playing it, in milliseconds. */
  readonly playedMs?: Readonly<Record<string, number>>;
}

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

/** The strings of a saved list; empty for anything else. */
const stringsOf = (raw: unknown): string[] =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];

/** The progress a saved record holds, leaving out every part that is not what it should be. */
function progressOf(d: Partial<WorldProgress>): WorldProgress {
  const banked = parseBanked(d.banked);
  const found = stringsOf(d.found);
  const networked = stringsOf(d.networked);
  const perks = parsePerks(d.perks);
  const beaten = stringsOf(d.beaten);
  return {
    version: 1,
    ...playedOf(d.playedMs),
    ...(perks ? { perks } : {}),
    ep: typeof d.ep === "number" && d.ep > 0 ? d.ep : 0,
    best: parseBest(d.best),
    ...(banked ? { banked } : {}),
    ...(found.length > 0 ? { found } : {}),
    ...(networked.length > 0 ? { networked } : {}),
    ...(beaten.length > 0 ? { beaten } : {}),
    ...(typeof d.lastPlayed === "string" && d.lastPlayed ? { lastPlayed: d.lastPlayed } : {}),
  };
}

/** Reads progress text; anything unusable gives an empty progress. */
export function parseProgress(text: string | undefined): WorldProgress {
  if (!text) return emptyProgress();
  try {
    const d = JSON.parse(text) as Partial<WorldProgress> | null;
    return d?.version === 1 ? progressOf(d) : emptyProgress();
  } catch {
    return emptyProgress();
  }
}
