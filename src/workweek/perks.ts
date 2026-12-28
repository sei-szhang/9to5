import { COMPUTER_WORDS, fillStation, type StationWords } from "./starting-point";

/**
 * Perks (SCR-1290): bought with a world's banked EP and equipped one per tier. The world's
 * Perks element (`9to5-perks`) says which are offered and what they cost; this file is what each
 * one is called and which run rules it changes.
 */

export type PerkTheme = "movement" | "knowledge" | "focus" | "people";
/** A perk's tier: its price band; one of each is equipped. */
export type PerkTier = 1 | 2 | 3;

/** The themes, in the order the tree shows them. */
export const PERK_THEMES: readonly PerkTheme[] = ["movement", "knowledge", "focus", "people"];
/** What each theme is called. */
export const PERK_THEME_NAMES: Readonly<Record<PerkTheme, string>> = {
  movement: "Movement",
  knowledge: "Knowledge",
  focus: "Focus",
  people: "People",
};
/** The tiers, cheapest first. */
export const PERK_TIERS: readonly PerkTier[] = [1, 2, 3];
/** The price of a perk the world does not price itself. */
export const PERK_COSTS: Readonly<Record<PerkTier, number>> = { 1: 25, 2: 50, 3: 100 };
/** The share of a finished week's EP added on top, when the world does not say. */
export const DEFAULT_FINISH_BONUS = 0.2;

const perk = (theme: PerkTheme, tier: PerkTier, icon: string, name: string, text: string) => ({
  theme,
  tier,
  icon,
  name,
  text,
});

/** Every perk the game knows. An id stays when its perk is replaced, so world files still name it. */
export const PERKS = {
  "brisk-walk": perk("movement", 1, "👟", "Brisk Walk", "Walk 15% faster."),
  "second-wind": perk("movement", 2, "🏃", "Errand Runner", "Walk 5% faster per task done."),
  "back-to-work": perk(
    "movement",
    2,
    "🖥️",
    "Back to Work",
    "Teleport to your {station}. 4 h cooldown.",
  ),
  "room-hop": perk("movement", 3, "🌀", "Room Hop", "Teleport to visited rooms. 4 h cooldown."),
  "express-pass": perk(
    "movement",
    3,
    "🎫",
    "Express Pass",
    "Teleport to visited stairs and elevators. 4 h cooldown.",
  ),
  "insiders-map": perk("knowledge", 1, "🗺️", "Insider's Map", "Every floor is on the map."),
  "process-of-elimination": perk(
    "knowledge",
    1,
    "❎",
    "Process of Elimination",
    "Two wrong trivia answers are always grayed out.",
  ),
  "early-word": perk(
    "knowledge",
    2,
    "binoculars",
    "Future Sight",
    "Your tasks always say what to do next.",
  ),
  "treasure-sense": perk(
    "knowledge",
    2,
    "💎",
    "Treasure Sense",
    "The map marks collectibles not yet found.",
  ),
  "remote-work": perk("knowledge", 3, "💻", "Remote Work", "Use your {station} from anywhere."),
  "grace-period": perk(
    "focus",
    1,
    "⏳",
    "Grace Period",
    "Task deadlines move to the end of the day.",
  ),
  "two-in-the-tank": perk("focus", 1, "🔋", "Two in the Tank", "Hold two hints."),
  "extra-seconds": perk(
    "focus",
    2,
    "⏱️",
    "Extra Seconds",
    "Countdown minigames get 5 bonus seconds.",
  ),
  "quick-recharge": perk(
    "focus",
    2,
    "⚡",
    "Quick Recharge",
    "Hints and teleports recharge twice as fast.",
  ),
  "better-hints": perk("focus", 3, "🧠", "Mastermind", "A hint solves the minigame perfectly."),
  "first-impression": perk("people", 1, "🤝", "First Impression", "Start with 20 more Reputation."),
  "projecting-voice": perk(
    "people",
    1,
    "🦋",
    "Social Butterfly",
    "Social capital never moves the wrong way.",
  ),
  "people-greeter": perk(
    "people",
    1,
    "👋",
    "People Greeter",
    "The {directory} lists everyone and walks you to people you have met.",
  ),
  "thick-skin": perk("people", 2, "🛡️", "Thick Skin", "Reputation losses are halved."),
  networker: perk(
    "people",
    3,
    "🔗",
    "Networker",
    "Teleport to people you have met, and one more social question each.",
  ),
} as const;

/**
 * Perks the game no longer has. A world file that still lists one loads without it (SCR-2370);
 * a saved pool gets it back at what was paid ({@link OfferedPerk} is never one of these).
 */
export const RETIRED_PERKS: readonly string[] = ["hold-the-door"];

/** A perks document without the retired perks it lists. */
export function withoutRetired(doc: unknown): unknown {
  const perks = (doc as { perks?: unknown } | null | undefined)?.perks;
  if (!Array.isArray(perks)) return doc;
  const kept = perks.filter(
    (p) => !RETIRED_PERKS.includes((p as { id?: string } | null)?.id ?? ""),
  );
  return kept.length === perks.length ? doc : { ...(doc as object), perks: kept };
}

/** The id of a perk the game knows. */
export type PerkId = keyof typeof PERKS;
/** Every perk id, in catalog order. */
export const PERK_IDS = Object.keys(PERKS) as readonly PerkId[];

/** `9to5-perks`: whether a scenario has perks, and which. */
export interface PerksConfig {
  readonly format: "9to5-perks";
  readonly version: 1;
  readonly id: string;
  readonly enabled: boolean;
  /** With `enabled` false: whether everyone has every perk, or nobody has any (the default). */
  readonly all?: "enabled" | "disabled";
  readonly finishBonus?: number;
  /** The perks offered; every perk when left out. */
  readonly perks?: readonly {
    readonly id: string;
    readonly name?: string;
    readonly costEp?: number;
  }[];
}

/** A perk as a world offers it. */
export interface OfferedPerk {
  readonly id: PerkId;
  readonly name: string;
  readonly text: string;
  readonly icon: string;
  readonly theme: PerkTheme;
  readonly tier: PerkTier;
  readonly cost: number;
}

/** The perks whose icon is a computer: a world's own starting point shows its mark instead. */
const STATION_PERKS: readonly PerkId[] = ["back-to-work", "remote-work"];

/** The perks a config lists, in catalog order, with the world's names, prices and words. */
export function offeredPerks(
  config: PerksConfig | undefined,
  words: StationWords = COMPUTER_WORDS,
): readonly OfferedPerk[] {
  if (!config) return [];
  const listed = new Map((config.perks ?? PERK_IDS.map((id) => ({ id }))).map((p) => [p.id, p]));
  return PERK_IDS.flatMap((id) => {
    const own = listed.get(id) as { name?: string; costEp?: number } | undefined;
    if (!own) return [];
    const base = PERKS[id];
    const icon = (STATION_PERKS.includes(id) ? words.mark : undefined) ?? base.icon;
    const text = fillStation(base.text, words);
    const name = own.name ?? base.name;
    return [{ ...base, id, icon, text, name, cost: own.costEp ?? PERK_COSTS[base.tier] }];
  });
}

/**
 * True when every offered perk of an earlier tier in `id`'s theme is enabled, which enabling `id`
 * asks for (SCR-1961).
 */
export function tierOpen(
  offered: readonly { readonly id: string }[],
  owned: ReadonlySet<string>,
  id: string,
): boolean {
  // A world file may name an id this build does not know.
  const known = PERKS as Readonly<Record<string, { theme: PerkTheme; tier: PerkTier } | undefined>>;
  const perk = known[id];
  if (!perk) return true;
  return offered.every((o) => {
    const other = known[o.id];
    return other?.theme !== perk.theme || other.tier >= perk.tier || owned.has(o.id);
  });
}

/**
 * The perks a run has: with perks on, the equipped ones that are owned and offered, one per tier;
 * with perks off, all of the offered ones or none, as the config says.
 */
export function activePerks(
  config: PerksConfig | undefined,
  owned: ReadonlySet<string>,
  equipped: readonly string[],
): readonly PerkId[] {
  const offered = offeredPerks(config);
  if (!config) return [];
  if (!config.enabled) return config.all === "enabled" ? offered.map((p) => p.id) : [];
  const tiers = new Set<PerkTier>();
  return offered.flatMap((p) => {
    if (!equipped.includes(p.id) || !owned.has(p.id) || tiers.has(p.tier)) return [];
    if (!tierOpen(offered, owned, p.id)) return [];
    tiers.add(p.tier);
    return [p.id];
  });
}

/**
 * The most EP a world's pool holds, spent and unspent together: the price of every perk it
 * sells. Undefined when it sells none, so the pool has no limit.
 */
export function epCap(config: PerksConfig | undefined): number | undefined {
  return config?.enabled ? offeredPerks(config).reduce((sum, p) => sum + p.cost, 0) : undefined;
}

/**
 * Whether a world pays EP at all: only where players enable perks with it (SCR-1962). Elsewhere
 * none is earned, shown or banked.
 */
export function paysEp(config: PerksConfig | undefined): boolean {
  return config?.enabled === true;
}

/** The names of the offered perks a run could have bought and does not have; none with perks off. */
export function lockedPerks(
  config: PerksConfig | undefined,
  active: readonly PerkId[],
): Readonly<Partial<Record<PerkId, string>>> {
  if (!config?.enabled) return {};
  const locked = offeredPerks(config).filter((p) => !active.includes(p.id));
  return Object.fromEntries(locked.map((p) => [p.id, p.name]));
}

/** The share of a finished week's EP banked on top; 0 with perks off. */
export function finishBonusOf(config: PerksConfig | undefined): number {
  return config?.enabled ? (config.finishBonus ?? DEFAULT_FINISH_BONUS) : 0;
}
