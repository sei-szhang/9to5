import {
  dayName,
  dayReport,
  goalNames,
  SOCIAL_AXES,
  startWith,
  scenarioLabel,
  withPlayerName,
  type PlayerNames,
  type CharacterAdjust,
  type WorldCharacter,
  type GoalNames,
  type GoalStatus,
  type WorldFiles,
  type WorldPackage,
  type WorldScenario,
  type SocialAxis,
  paysEp,
  withoutEp,
  type PerksConfig,
} from "../../workweek";
import { roomLine } from "../../world";

/** What the scenario popup shows about one scenario (SCR-540). */
export interface ScenarioCard {
  readonly id: string;
  /** The scenario's job title, else its id. */
  readonly title: string;
  /** The scenario to beat before this one opens (SCR-1511). */
  readonly requires: string | undefined;
  /** The character chosen when the popup opens on this scenario. */
  readonly characterId: string | undefined;
  /** "Floor 1, 101 · West office": where the run starts; undefined when the scenario names no room. */
  readonly startsIn: string | undefined;
  readonly role: string | undefined;
  readonly background: string | undefined;
  readonly goal: string | undefined;
  /** "Easy", "Medium" or "Hard", when the author rates the scenario. */
  readonly difficulty: string | undefined;
  /**
   * What the run starts with, for a character's adjustments (none: the scenario alone), drawn as
   * bars (SCR-790).
   */
  readonly start: (adjust?: CharacterAdjust) => StartValues;
  /**
   * What each day asks for, in file order, from where a character's start stands; empty when the
   * scenario asks for nothing.
   */
  readonly days: (adjust?: CharacterAdjust) => readonly DayCard[];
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

/** A card with the chosen character's name where its texts say `{player}`. */
export function namedCard(card: ScenarioCard, who: PlayerNames): ScenarioCard {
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
  v: WorldScenario,
  start: StartValues,
  names: GoalNames,
  bank: unknown,
): readonly DayCard[] {
  const tasks = (bank as WorldFiles["taskBank"] | undefined)?.tasks ?? [];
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
        collected: 0,
        gamesOn: () => 0,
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

/** The starting Reputation (the scenario's, else the rules') and social capital. */
function startOf(v: WorldScenario, rules: unknown, by?: CharacterAdjust): StartValues {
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

/** What the popup shows about one character (SCR-620). */
export interface CharacterCard {
  readonly id: string;
  readonly name: string;
  readonly firstName: string;
  readonly lastName?: string | undefined;
  readonly look: WorldCharacter["person"];
  readonly adjust: CharacterAdjust | undefined;
}

/** One card per character, in file order. */
export function characterCards(pkg: WorldPackage): readonly CharacterCard[] {
  return pkg.characters.map((a) => ({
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
    readonly label?: unknown;
    readonly description?: unknown;
    readonly spaces?: readonly Named[];
  }
  const floors = (blueprint as { floors?: readonly Named[] } | undefined)?.floors;
  const floor = floors?.find((f) => f.id === room.floorId);
  const space = floor?.spaces?.find((s) => s.id === room.spaceId);
  const nameOf = (item: Named | undefined, id: string): string =>
    typeof item?.label === "string" ? item.label : id;
  const description = typeof space?.description === "string" ? space.description : undefined;
  return `${nameOf(floor, room.floorId)}, ${roomLine(nameOf(space, room.spaceId), description)}`;
}

/** One card per scenario, in file order. `read` gives a world file by its path. */
export function scenarioCards(
  pkg: WorldPackage,
  read: (path: string) => unknown,
): readonly ScenarioCard[] {
  const blueprint = read(pkg.blueprint);
  const bank = pkg.library ? read(pkg.library.taskBank) : undefined;
  const names = goalNames({
    taskBank: (bank ?? { tasks: [] }) as WorldFiles["taskBank"],
  });
  const carry = (v: WorldScenario): string | undefined =>
    v.carryOver
      ? `${String(v.carryOver.percent)}% of the PP above a day's goal, up to ${String(v.carryOver.max)}, comes off the next day's goal.`
      : undefined;
  return pkg.scenarios.map((v) => ({
    id: v.id,
    title: scenarioLabel(v),
    requires: v.requires,
    characterId: v.character ?? pkg.characters[0]?.id,
    startsIn: v.startRoom ? roomName(blueprint, v.startRoom) : undefined,
    role: v.intro?.role,
    background: v.intro?.background,
    goal: v.intro?.goal,
    difficulty: v.difficulty && v.difficulty.charAt(0).toUpperCase() + v.difficulty.slice(1),
    start: (by) => startOf(v, read(v.config.rules), by),
    days: (by) => {
      const days = daysOf(v, startOf(v, read(v.config.rules), by), names, bank);
      const perks = v.config.perks === undefined ? undefined : read(v.config.perks);
      if (paysEp(perks as PerksConfig | undefined)) return days;
      return days.map((d) => ({ ...d, bonus: d.bonus.map(withoutEp) }));
    },
    carryOver: carry(v),
  }));
}
