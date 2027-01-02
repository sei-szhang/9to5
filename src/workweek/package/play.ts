/** What a run takes from a package: the picked scenario, the player and the files to load. */
import type { WorldPackage, PlayerIdentity } from "./schema";
import type { WorldScenario } from "./scenarios";
import type { WorldCharacter, CharacterAdjust } from "./characters";
import type { StartValues } from "../objective-schema";
import { SOCIAL_AXES, SOCIAL_MIN, SOCIAL_MAX } from "../social";
import type { WorldPaths } from "../types";
import type { StartingPoint } from "../starting-point";

/** The scenario with `id`, else the first one; undefined for a blueprint-only package. */
export function pickScenario(pkg: WorldPackage, id?: string): WorldScenario | undefined {
  return pkg.scenarios.find((v) => v.id === id) ?? pkg.scenarios[0];
}

/** The character with `id`, else the scenario's own default, else the first one. */
export function pickCharacter(
  pkg: WorldPackage,
  v: WorldScenario,
  id?: string,
): WorldCharacter | undefined {
  const byId = (wanted: string | undefined) => pkg.characters.find((a) => a.id === wanted);
  return byId(id) ?? byId(v.character) ?? pkg.characters[0];
}

/** What a scenario is called in lists: its episode name, else its job title, else its id. */
export function scenarioLabel(v: WorldScenario): string {
  return v.episode ?? (v.title || v.id);
}

/** The player of a run: the character in the scenario's job and room. */
export function playerOf(v: WorldScenario, a: WorldCharacter): PlayerIdentity {
  return {
    name: a.name,
    firstName: a.firstName,
    lastName: a.lastName,
    title: v.title,
    startRoom: v.startRoom,
    person: a.person,
  };
}

/**
 * A scenario's starting values with a character's adjustments added, kept within the scales.
 * `reputation` is the rules' scale and start, used when the scenario sets no Reputation.
 */
export function startWith(
  start: StartValues | undefined,
  by: CharacterAdjust | undefined,
  reputation: { readonly start: number; readonly min: number; readonly max: number },
): StartValues | undefined {
  if (!by) return start;
  const within = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const social = { ...start?.social };
  for (const axis of SOCIAL_AXES) {
    const add = by.social?.[axis];
    if (add) social[axis] = within((social[axis] ?? 0) + add, SOCIAL_MIN, SOCIAL_MAX);
  }
  return {
    reputation: within(
      (start?.reputation ?? reputation.start) + (by.reputation ?? 0),
      reputation.min,
      reputation.max,
    ),
    social,
  };
}

/** The names a world's texts can ask for. */
export interface PlayerNames {
  readonly name: string;
  readonly firstName: string;
  readonly lastName?: string | undefined;
}

/** Puts the character's names where texts say `{player}`, `{first}` or `{last}`. */
export function withPlayerName<T>(value: T, who: PlayerNames): T {
  if (typeof value === "string")
    return value.replace(/\{(player|first|last)\}/g, (_, key: string) =>
      key === "player" ? who.name : key === "first" ? who.firstName : (who.lastName ?? ""),
    ) as T;
  if (Array.isArray(value)) return value.map((x: unknown) => withPlayerName(x, who)) as T;
  if (
    value === null ||
    typeof value !== "object" ||
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return value;
  return Object.fromEntries(
    Object.entries(value).map(([k, x]) => [k, withPlayerName(x, who)]),
  ) as T;
}

/** The file paths one scenario loads with, for {@link loadWorldFiles}. */
export interface LoadList {
  readonly paths: WorldPaths;
  /** The scenario loaded, for the parts of the shared elements that are its own. */
  readonly scenarioId?: string | undefined;
  /** The package's `days`. */
  readonly days?: number | undefined;
  /** The package's `startingPoint`. */
  readonly startingPoint?: StartingPoint | undefined;
  readonly puzzleBanks: readonly { readonly gameType: string; readonly file: string }[];
}

/** The file list of a package's scenario (the package must have a library). */
export function loadListOf(pkg: WorldPackage, v: WorldScenario): LoadList | undefined {
  const lib = pkg.library;
  if (!lib) return undefined;
  const paths: WorldPaths = {
    setup: v.config.setup,
    blueprint: pkg.blueprint,
    furnishingBank: lib.furnishingBank,
    furnishingLayout: v.config.furnishingLayout,
    peopleBank: lib.peopleBank,
    dialogueBank: lib.dialogueBank,
    triviaBank: lib.triviaBank,
    taskBank: lib.taskBank,
    scheduleBank: lib.scheduleBank,
    playerSchedule: v.config.playerSchedule,
    rules: v.config.rules,
    ...(v.config.finishes !== undefined ? { finishes: v.config.finishes } : {}),
    ...(v.config.access !== undefined ? { access: v.config.access } : {}),
    ...(v.config.pictures !== undefined ? { pictures: v.config.pictures } : {}),
    ...(lib.imageBank !== undefined ? { imageBank: lib.imageBank } : {}),
    ...(v.config.sounds !== undefined ? { sounds: v.config.sounds } : {}),
    ...(lib.audioBank !== undefined ? { audioBank: lib.audioBank } : {}),
    ...(v.config.endings !== undefined ? { endings: v.config.endings } : {}),
    ...(v.config.collectibles !== undefined ? { collectibles: v.config.collectibles } : {}),
    ...(v.config.perks !== undefined ? { perks: v.config.perks } : {}),
    ...(lib.decorationBank !== undefined ? { decorationBank: lib.decorationBank } : {}),
    ...(lib.questionBank !== undefined ? { questionBank: lib.questionBank } : {}),
  };
  return {
    paths,
    scenarioId: v.id,
    puzzleBanks: lib.puzzleBanks,
    ...(pkg.days ? { days: pkg.days } : {}),
    ...(pkg.startingPoint ? { startingPoint: pkg.startingPoint } : {}),
  };
}

/** The folder part of a path (`lib/furnishing-bank.json` → `lib/`; top level → ""). */
export function dirOf(path: string): string {
  return path.slice(0, path.lastIndexOf("/") + 1);
}
