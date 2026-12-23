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
  "process-of-elimination": perk(
    "knowledge",
    1,
    "❎",
    "Process of elimination",
    "One wrong quiz answer is always grayed out. Help then grays out others.",
  ),
  "grace-period": perk(
    "focus",
    1,
    "⏳",
    "Grace period",
    "Task deadlines move 2 game hours later, but never past 17:00.",
  ),
  "two-in-the-tank": perk("focus", 1, "🔋", "Two in the tank", "Hold two Help charges."),
  "quick-recharge": perk("focus", 2, "⚡", "Quick recharge", "Help recharges in half the time."),
  "better-hints": perk(
    "focus",
    3,
    "💡",
    "Better hints",
    "Help grays out three quiz answers and fills in more of a Sudoku.",
  ),
  "first-impression": perk("people", 1, "🤝", "First impression", "Start with 10 more Reputation."),
  "thick-skin": perk("people", 3, "🛡️", "Thick skin", "Reputation losses are halved."),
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

/** The share of a finished week's EP banked on top; 0 with perks off. */
export function finishBonusOf(config: PerksConfig | undefined): number {
  return config?.enabled ? (config.finishBonus ?? DEFAULT_FINISH_BONUS) : 0;
}
