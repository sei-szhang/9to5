import {
  dayName,
  goalNames,
  goalText,
  limitText,
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  type GoalNames,
  type ScenarioFiles,
  type ScenarioPackage,
  type ScenarioVariant,
} from "../../workweek";

/** What the variant popup shows about one variant (SCR-540). */
export interface VariantCard {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  readonly look: ScenarioVariant["player"]["person"];
  /** "Floor 1, West office": where the run starts; undefined when the variant names no room. */
  readonly startsIn: string | undefined;
  readonly role: string | undefined;
  readonly background: string | undefined;
  readonly level: string | undefined;
  readonly goal: string | undefined;
  /** Game hours between Help requests (difficulty). */
  readonly helpHours: number;
  /** "Easy", "Medium" or "Hard", when the author rates the variant. */
  readonly difficulty: string | undefined;
  /** What the run starts with: Reputation, then every social capital axis that is not zero. */
  readonly start: readonly string[];
  /** What each day asks for, in file order; empty when the variant asks for nothing. */
  readonly days: readonly DayCard[];
  /** How a strong day lowers the next PP goal. */
  readonly carryOver: string | undefined;
}

/** One day's objectives as lines of text. */
export interface DayCard {
  readonly day: string;
  /** "Meet 2 of these" when the day lets the player choose. */
  readonly pick: string | undefined;
  readonly goals: readonly string[];
  readonly limits: readonly string[];
  readonly bonus: readonly string[];
}

function daysOf(v: ScenarioVariant, names: GoalNames): readonly DayCard[] {
  return (v.objectives ?? []).map((d) => ({
    day: dayName(d.day),
    pick:
      d.pick !== undefined && d.pick < d.goals.length
        ? `Meet ${String(d.pick)} of these`
        : undefined,
    goals: d.goals.map((g) => goalText(g, names)),
    limits: d.limits.map(limitText),
    bonus: d.bonus.map((g) => `${goalText(g, names)} (+${String(g.ep)} EP)`),
  }));
}

/** The starting Reputation (the variant's, else the rules') and the non-zero social capital. */
function startOf(v: ScenarioVariant, rules: unknown): readonly string[] {
  const fallback = (rules as { reputation?: { start?: unknown } } | undefined)?.reputation?.start;
  const reputation = v.start?.reputation ?? (typeof fallback === "number" ? fallback : undefined);
  const social = SOCIAL_AXES.flatMap((axis) => {
    const value = v.start?.social?.[axis] ?? 0;
    const info = SOCIAL_AXIS_INFO[axis];
    if (value === 0) return [];
    const signed = value > 0 ? `+${String(value)}` : String(value);
    return [`${info.label} ${signed} (${value > 0 ? info.high : info.low})`];
  });
  return [...(reputation === undefined ? [] : [`Reputation ${String(reputation)}`]), ...social];
}

/** The names the blueprint gives a floor and a room, else their ids. */
function roomName(
  blueprint: unknown,
  room: { readonly floorId: string; readonly spaceId: string },
): string {
  interface Named {
    readonly id?: unknown;
    readonly name?: unknown;
    readonly spaces?: readonly Named[];
  }
  const floors = (blueprint as { floors?: readonly Named[] } | undefined)?.floors;
  const floor = floors?.find((f) => f.id === room.floorId);
  const space = floor?.spaces?.find((s) => s.id === room.spaceId);
  const nameOf = (item: Named | undefined, id: string): string =>
    typeof item?.name === "string" ? item.name : id;
  return `${nameOf(floor, room.floorId)}, ${nameOf(space, room.spaceId)}`;
}

/** One card per variant, in file order. `read` gives a scenario file by its path. */
export function variantCards(
  pkg: ScenarioPackage,
  read: (path: string) => unknown,
): readonly VariantCard[] {
  const blueprint = read(pkg.blueprint);
  const bank = pkg.library ? read(pkg.library.taskBank) : undefined;
  const names = goalNames({
    taskBank: (bank ?? { tasks: [] }) as ScenarioFiles["taskBank"],
  });
  const carry = (v: ScenarioVariant): string | undefined =>
    v.carryOver
      ? `${String(v.carryOver.percent)}% of the PP above a day's goal, up to ${String(v.carryOver.max)}, comes off the next day's goal.`
      : undefined;
  return pkg.variants.map((v) => ({
    id: v.id,
    name: v.player.name,
    title: v.player.title,
    look: v.player.person,
    startsIn: v.player.startRoom ? roomName(blueprint, v.player.startRoom) : undefined,
    role: v.intro?.role,
    background: v.intro?.background,
    level: v.intro?.level,
    goal: v.intro?.goal,
    helpHours: v.helpCooldownHours,
    difficulty: v.difficulty && v.difficulty.charAt(0).toUpperCase() + v.difficulty.slice(1),
    start: startOf(v, read(v.config.rules)),
    days: daysOf(v, names),
    carryOver: carry(v),
  }));
}
