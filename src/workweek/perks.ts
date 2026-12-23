/**
 * Perks (SCR-1290): bought with a scenario's banked EP and equipped one per tier. The scenario's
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
/** The price of a perk the scenario does not price itself. */
export const PERK_COSTS: Readonly<Record<PerkTier, number>> = { 1: 25, 2: 50, 3: 100 };
/** The share of a finished week's EP added on top, when the scenario does not say. */
export const DEFAULT_FINISH_BONUS = 0.2;

const perk = (theme: PerkTheme, tier: PerkTier, icon: string, name: string, text: string) => ({
  theme,
  tier,
  icon,
  name,
  text,
});

/** Every perk the game knows. */
export const PERKS = {
  "brisk-walk": perk("movement", 1, "👟", "Brisk Walk", "Walk 10% faster, on top of game speed."),
  "second-wind": perk(
    "movement",
    2,
    "🌬️",
    "Second Wind",
    "Walk 25% faster for 30 game minutes after finishing a task.",
  ),
  "back-to-work": perk(
    "movement",
    2,
    "🖥️",
    "Back to Work",
    "Teleport to your starting computer from the map. 2 hour cooldown.",
  ),
  "room-hop": perk(
    "movement",
    3,
    "🚪",
    "Room Hop",
    "Teleport to any room on this floor you have been in, from the map. 2 hour cooldown.",
  ),
  "express-pass": perk(
    "movement",
    3,
    "🎫",
    "Express Pass",
    "Teleport to the stairs or elevator of any floor you have visited, from the map. 2 hour cooldown.",
  ),
  "insiders-map": perk(
    "knowledge",
    1,
    "🗺️",
    "Insider's Map",
    "Every floor is on the map from the start, and locked doors say what opens them.",
  ),
  "process-of-elimination": perk(
    "knowledge",
    1,
    "❎",
    "Process of Elimination",
    "One wrong quiz answer is always grayed out. Help then grays out others.",
  ),
  "early-word": perk(
    "knowledge",
    2,
    "💬",
    "Early Word",
    "The People directory shows what each coworker offers today.",
  ),
  "treasure-sense": perk(
    "knowledge",
    2,
    "💎",
    "Treasure Sense",
    "The map marks rooms with a collectible you have not found.",
  ),
  "hold-the-door": perk(
    "knowledge",
    2,
    "🧱",
    "Hold the Door",
    "Doors you open stay open for the whole run.",
  ),
  "remote-work": perk(
    "knowledge",
    3,
    "💻",
    "Remote Work",
    "The mail icon becomes your computer: use it from anywhere.",
  ),
  "grace-period": perk(
    "focus",
    1,
    "⏳",
    "Grace Period",
    "Task deadlines move 2 game hours later, but never past 17:00.",
  ),
  "two-in-the-tank": perk("focus", 1, "🔋", "Two in the Tank", "Hold two Help charges."),
  "extra-seconds": perk(
    "focus",
    2,
    "⏱️",
    "Extra Seconds",
    "Minigames with a countdown get 5 bonus seconds. Speed is still scored on the original time.",
  ),
  "quick-recharge": perk(
    "focus",
    2,
    "⚡",
    "Quick Recharge",
    "Help and every teleport recharge in half the time.",
  ),
  "better-hints": perk(
    "focus",
    3,
    "💡",
    "Better Hints",
    "Help grays out three quiz answers and fills in more of a Sudoku.",
  ),
  "first-impression": perk("people", 1, "🤝", "First Impression", "Start with 10 more Reputation."),
  "projecting-voice": perk(
    "people",
    1,
    "📣",
    "Projecting Voice",
    "Chat reaches anyone within 4 m, in any direction and through walls. Click coworkers from 4 m.",
  ),
  "people-greeter": perk(
    "people",
    1,
    "👋",
    "People Greeter",
    "A button in the People directory walks you to a coworker.",
  ),
  "thick-skin": perk("people", 3, "🛡️", "Thick Skin", "Reputation losses are halved."),
  networker: perk(
    "people",
    3,
    "🔗",
    "Networker",
    "Each coworker's social question counts 4 times a run, not 3.",
  ),
} as const;

/** The id of a perk the game knows. */
export type PerkId = keyof typeof PERKS;
/** Every perk id, in catalog order. */
export const PERK_IDS = Object.keys(PERKS) as readonly PerkId[];

/** True for a perk the game knows. */
export const isPerkId = (id: string): id is PerkId => Object.hasOwn(PERKS, id);

/** `9to5-perks`: whether a variant has perks, and which. */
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

/** A perk as a scenario offers it. */
export interface OfferedPerk {
  readonly id: PerkId;
  readonly name: string;
  readonly text: string;
  readonly icon: string;
  readonly theme: PerkTheme;
  readonly tier: PerkTier;
  readonly cost: number;
}

/** The perks a config lists, in catalog order, with the scenario's names and prices. */
export function offeredPerks(config: PerksConfig | undefined): readonly OfferedPerk[] {
  if (!config) return [];
  const listed = new Map((config.perks ?? PERK_IDS.map((id) => ({ id }))).map((p) => [p.id, p]));
  return PERK_IDS.flatMap((id) => {
    const own = listed.get(id) as { name?: string; costEp?: number } | undefined;
    if (!own) return [];
    const base = PERKS[id];
    return [
      { ...base, id, name: own.name ?? base.name, cost: own.costEp ?? PERK_COSTS[base.tier] },
    ];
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
    tiers.add(p.tier);
    return [p.id];
  });
}

/**
 * The most EP a scenario's pool holds, spent and unspent together: the price of every perk it
 * sells. Undefined when it sells none, so the pool has no limit.
 */
export function epCap(config: PerksConfig | undefined): number | undefined {
  return config?.enabled ? offeredPerks(config).reduce((sum, p) => sum + p.cost, 0) : undefined;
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
