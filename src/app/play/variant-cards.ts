import {
  dayName,
  goalNames,
  goalText,
  limitText,
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  startWith,
  variantLabel,
  withPlayerName,
  type AvatarAdjust,
  type ScenarioAvatar,
  type GoalNames,
  type ScenarioFiles,
  type ScenarioPackage,
  type ScenarioVariant,
} from "../../workweek";

/** What the variant popup shows about one variant (SCR-540). */
export interface VariantCard {
  readonly id: string;
  /** The variant's job title, else its id. */
  readonly title: string;
  /** The avatar chosen when the popup opens on this variant. */
  readonly avatarId: string | undefined;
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
  /**
   * What the run starts with, for an avatar's adjustments (none: the variant alone):
   * Reputation, then every social capital axis that is not zero.
   */
  readonly start: (adjust?: AvatarAdjust) => readonly string[];
  /** What each day asks for, in file order; empty when the variant asks for nothing. */
  readonly days: readonly DayCard[];
  /** How a strong day lowers the next PP goal. */
  readonly carryOver: string | undefined;
}

/** A card with the chosen avatar's name where its texts say `{player}`. */
export function namedCard(card: VariantCard, name: string): VariantCard {
  return { ...withPlayerName({ ...card, start: undefined }, name), start: card.start };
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

/** The rules' Reputation start and scale, when the file gives them. */
function reputationOf(rules: unknown) {
  const r = (
    rules as { reputation?: { start?: unknown; min?: unknown; max?: unknown } } | undefined
  )?.reputation;
  const num = (v: unknown, fallback: number) => (typeof v === "number" ? v : fallback);
  return typeof r?.start === "number"
    ? { start: r.start, min: num(r.min, 0), max: num(r.max, 100) }
    : undefined;
}

/** The starting Reputation (the variant's, else the rules') and the non-zero social capital. */
function startOf(v: ScenarioVariant, rules: unknown, by?: AvatarAdjust): readonly string[] {
  const scale = reputationOf(rules);
  const start = scale ? startWith(v.start, by, scale) : v.start;
  const reputation = start?.reputation ?? scale?.start;
  const social = SOCIAL_AXES.flatMap((axis) => {
    const value = start?.social?.[axis] ?? 0;
    const info = SOCIAL_AXIS_INFO[axis];
    if (value === 0) return [];
    return [`${info.label} ${signed(value)} (${value > 0 ? info.high : info.low})`];
  });
  return [...(reputation === undefined ? [] : [`Reputation ${String(reputation)}`]), ...social];
}

const signed = (value: number): string => (value > 0 ? `+${String(value)}` : String(value));

/** What the popup shows about one avatar (SCR-620). */
export interface AvatarCard {
  readonly id: string;
  readonly name: string;
  readonly look: ScenarioAvatar["person"];
  readonly adjust: AvatarAdjust | undefined;
  /** "Warmth +5", one per strength or weakness; empty for a neutral avatar. */
  readonly strengths: readonly string[];
}

/** One card per avatar, in file order. */
export function avatarCards(pkg: ScenarioPackage): readonly AvatarCard[] {
  return pkg.avatars.map((a) => {
    const reputation = a.adjust?.reputation;
    const social = SOCIAL_AXES.flatMap((axis) => {
      const value = a.adjust?.social?.[axis];
      return value ? [`${SOCIAL_AXIS_INFO[axis].label} ${signed(value)}`] : [];
    });
    return {
      id: a.id,
      name: a.name,
      look: a.person,
      adjust: a.adjust,
      strengths: [...(reputation ? [`Reputation ${signed(reputation)}`] : []), ...social],
    };
  });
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
    title: variantLabel(v),
    avatarId: v.avatar ?? pkg.avatars[0]?.id,
    startsIn: v.startRoom ? roomName(blueprint, v.startRoom) : undefined,
    role: v.intro?.role,
    background: v.intro?.background,
    level: v.intro?.level,
    goal: v.intro?.goal,
    helpHours: v.helpCooldownHours,
    difficulty: v.difficulty && v.difficulty.charAt(0).toUpperCase() + v.difficulty.slice(1),
    start: (by) => startOf(v, read(v.config.rules), by),
    days: daysOf(v, names),
    carryOver: carry(v),
  }));
}
