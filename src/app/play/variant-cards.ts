import {
  dayName,
  dayReport,
  goalNames,
  SOCIAL_AXES,
  startWith,
  variantLabel,
  withPlayerName,
  type PlayerNames,
  type AvatarAdjust,
  type ScenarioAvatar,
  type GoalNames,
  type GoalStatus,
  type ScenarioFiles,
  type ScenarioPackage,
  type ScenarioVariant,
  type SocialAxis,
} from "../../workweek";

/** What the variant popup shows about one variant (SCR-540). */
export interface VariantCard {
  readonly id: string;
  /** The variant's job title, else its id. */
  readonly title: string;
  /** The variant to beat before this one opens (SCR-1511). */
  readonly requires: string | undefined;
  /** The avatar chosen when the popup opens on this variant. */
  readonly avatarId: string | undefined;
  /** "Floor 1, West office": where the run starts; undefined when the variant names no room. */
  readonly startsIn: string | undefined;
  readonly role: string | undefined;
  readonly background: string | undefined;
  readonly goal: string | undefined;
  /** "Easy", "Medium" or "Hard", when the author rates the variant. */
  readonly difficulty: string | undefined;
  /**
   * What the run starts with, for an avatar's adjustments (none: the variant alone), drawn as
   * bars (SCR-790).
   */
  readonly start: (adjust?: AvatarAdjust) => StartValues;
  /**
   * What each day asks for, in file order, from where an avatar's start stands; empty when the
   * variant asks for nothing.
   */
  readonly days: (adjust?: AvatarAdjust) => readonly DayCard[];
  /** How a strong day lowers the next PP goal. */
  readonly carryOver: string | undefined;
}

/** The values a run starts with. */
export interface StartValues {
  /** Reputation with its scale; undefined when the rules name none. */
  readonly reputation:
    | {
        readonly value: number;
        readonly min: number;
        readonly max: number;
        /** Below this the run fails (SCR-1450). */
        readonly minimum: number;
      }
    | undefined;
  readonly social: Readonly<Record<SocialAxis, number>>;
}

/** A card with the chosen avatar's name where its texts say `{player}`. */
export function namedCard(card: VariantCard, who: PlayerNames): VariantCard {
  return {
    ...withPlayerName({ ...card, start: undefined, days: undefined }, who),
    start: card.start,
    days: (by) => withPlayerName({ list: card.days(by) }, who).list,
  };
}

/** One day's objectives, as the run would report them before anything happened. */
export interface DayCard {
  readonly day: string;
  /** "Meet 2 of these" when the day lets the player choose. */
  readonly pick: string | undefined;
  readonly goals: readonly GoalStatus[];
  readonly limits: readonly GoalStatus[];
  readonly bonus: readonly GoalStatus[];
}

function daysOf(
  v: ScenarioVariant,
  start: StartValues,
  names: GoalNames,
  bank: unknown,
): readonly DayCard[] {
  const tasks = (bank as ScenarioFiles["taskBank"] | undefined)?.tasks ?? [];
  const reputation = start.reputation?.value ?? 0;
  return (v.objectives ?? []).flatMap((d) => {
    const report = dayReport(
      v,
      {
        names,
        reputation,
        social: start.social,
        ppOn: () => 0,
        finished: new Set(),
        epicTasks: (id) => tasks.filter((t) => t.epicId === id).map((t) => t.id),
        lowestReputation: () => reputation,
        helpOn: () => 0,
        reputationRange: start.reputation,
        minimumReputation: v.minReputation,
      },
      ["mon", "tue", "wed", "thu", "fri"].indexOf(d.day),
    );
    if (!report) return [];
    const { goals, limits, bonus, need } = report;
    const pick = need < goals.length ? `Meet ${String(need)} of these` : undefined;
    return [{ day: dayName(d.day), pick, goals, limits, bonus }];
  });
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

/** The starting Reputation (the variant's, else the rules') and social capital. */
function startOf(v: ScenarioVariant, rules: unknown, by?: AvatarAdjust): StartValues {
  const scale = reputationOf(rules);
  const start = scale ? startWith(v.start, by, scale) : v.start;
  const value = start?.reputation ?? scale?.start;
  const social = Object.fromEntries(
    SOCIAL_AXES.map((axis) => [axis, start?.social?.[axis] ?? 0]),
  ) as Record<SocialAxis, number>;
  return {
    reputation:
      value === undefined
        ? undefined
        : {
            value,
            min: scale?.min ?? 0,
            max: scale?.max ?? 100,
            minimum: v.minReputation ?? 0,
          },
    social,
  };
}

/** What the popup shows about one avatar (SCR-620). */
export interface AvatarCard {
  readonly id: string;
  readonly name: string;
  readonly firstName: string;
  readonly lastName?: string | undefined;
  readonly look: ScenarioAvatar["person"];
  readonly adjust: AvatarAdjust | undefined;
}

/** One card per avatar, in file order. */
export function avatarCards(pkg: ScenarioPackage): readonly AvatarCard[] {
  return pkg.avatars.map((a) => ({
    id: a.id,
    name: a.name,
    firstName: a.firstName,
    lastName: a.lastName,
    look: a.person,
    adjust: a.adjust,
  }));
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
    requires: v.requires,
    avatarId: v.avatar ?? pkg.avatars[0]?.id,
    startsIn: v.startRoom ? roomName(blueprint, v.startRoom) : undefined,
    role: v.intro?.role,
    background: v.intro?.background,
    goal: v.intro?.goal,
    difficulty: v.difficulty && v.difficulty.charAt(0).toUpperCase() + v.difficulty.slice(1),
    start: (by) => startOf(v, read(v.config.rules), by),
    days: (by) => daysOf(v, startOf(v, read(v.config.rules), by), names, bank),
    carryOver: carry(v),
  }));
}
