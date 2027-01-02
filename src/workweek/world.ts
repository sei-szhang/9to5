import { checkImages, imageUrl, type FolderAsset } from "./images";
import { checkWording } from "./check/wording";
import { checkAudio, clipBytes } from "./audio";
import { compileBlueprint, formatProblem, validateBlueprint, type Blueprint } from "../plan";
import type { WindowConfig } from "../world";
import { checkAccess, explorableRooms } from "./access-check";
import { checkWorld } from "./check";
import { indexPlan } from "./check/shared";
import { checkScenarioNames, forScenario } from "./scenario-banks";
import { resolveLayout } from "./furnish";
import { glbProblem, glbVariants } from "./glb";
import { BASE_MODELS } from "./base-models";
import { loadWorldFiles, type FileReader } from "./load";
import { checkObjectives, goalNames, goalText, type ScenarioRules } from "./objectives";
import type { StartValues } from "./objective-schema";
import {
  dirOf,
  loadListOf,
  pickCharacter,
  pickScenario,
  playerOf,
  readPackage,
  startWith,
  withPlayerName,
  type CharacterAdjust,
  type LoadList,
  type PlayerIdentity,
  type WorldPackage,
  type WorldScenario,
  type ScenarioIntro,
} from "./package";
import { greetByName } from "./greeting";
import { mergeThoughts, type Thoughts } from "./thoughts";
import type { DialogueBank, WorldFiles, WorldProblem } from "./types";
import { buildOffice, windowConfig, type BuiltOffice } from "./office";

/** Surface colors of one floor's rooms (docs/spec/04-world-format.md, "Building finishes"). */
interface Finishes {
  readonly defaultFloor: string | undefined;
  readonly defaultWall: string | undefined;
  /** By `floorId/spaceId`. */
  readonly rooms: ReadonlyMap<string, { readonly floor?: string; readonly wall?: string }>;
  /** Door leaf colors by door id (SCR-975). */
  readonly doors: ReadonlyMap<string, string>;
  readonly defaultDoor: string | undefined;
  /** Colors of the wall signs; the renderer's own when undefined. */
  readonly signs: { readonly board: string; readonly text: string } | undefined;
  /** Procedural and manual windows (SCR-180). */
  readonly windows: WindowConfig;
}

/** A loaded, validated Work Week world. */
export interface World {
  readonly files: WorldFiles;
  /** The dialogue bank before any name is filled in, for NPCs greeting each other. */
  readonly peerBank: DialogueBank;
  readonly plan: Blueprint;
  readonly office: BuiltOffice;
  readonly finishes: Finishes;
  /** The image bank's pictures as data URLs, by image id (SCR-550). */
  readonly images: ReadonlyMap<string, string>;
  /** The rooms of each floor the player can ever be in, for the discovery bar (SCR-1075). */
  readonly rooms: ReadonlyMap<string, readonly string[]>;
  /** The audio clips whose files are there, by clip id (SCR-820). */
  readonly audio: ReadonlyMap<string, Uint8Array>;
  /** Web build only: clips that are files beside the page, by clip id (SCR-1280). */
  readonly songs?: ReadonlyMap<string, string>;
  /** The scenario played (SCR-050): its id and the player's identity. */
  readonly scenario?: PlayedScenario;
}

/** The parts of a scenario a run uses. */
interface PlayedScenario extends ScenarioRules {
  readonly id: string;
  /** The character played, when the run comes from a package. */
  readonly characterId?: string;
  /** The character's adjustments to the starting values; already in `start` once loaded. */
  readonly adjust?: CharacterAdjust | undefined;
  readonly player: PlayerIdentity;
  readonly intro?: ScenarioIntro | undefined;
  /** The scenario to beat before this one can be started (SCR-1511). */
  readonly requires?: string | undefined;
}

/** Result of {@link loadWorld}. */
export interface WorldLoad {
  /** Present when there are no problems (warnings do not count). */
  readonly world: World | undefined;
  readonly problems: readonly WorldProblem[];
}

/** Door leaf colors (SCR-975) and the colors of the wall signs. */
function doorPaint(fin: WorldFiles["finishes"]): Pick<Finishes, "doors" | "defaultDoor" | "signs"> {
  return {
    signs: fin?.signColors,
    doors: new Map((fin?.doorColors ?? []).map((d) => [d.connectionId, d.color])),
    defaultDoor: fin?.defaultDoorColor,
  };
}

/** Room colors: the room preset's field, then the default preset's, then the renderer's. */
function resolveFinishes(files: WorldFiles): Finishes {
  const presets = new Map((files.decorationBank?.presets ?? []).map((p) => [p.id, p]));
  const fin = files.finishes;
  const def = fin?.defaultPresetId !== undefined ? presets.get(fin.defaultPresetId) : undefined;
  const rooms = new Map<string, { floor?: string; wall?: string }>();
  for (const o of fin?.roomOverrides ?? []) {
    const p = o.presetId !== undefined ? presets.get(o.presetId) : undefined;
    if (!p) continue;
    rooms.set(`${o.floorId}/${o.spaceId}`, {
      ...(p.floorColor !== undefined ? { floor: p.floorColor } : {}),
      ...(p.wallColor !== undefined ? { wall: p.wallColor } : {}),
    });
  }
  return {
    defaultFloor: def?.floorColor,
    defaultWall: def?.wallColor,
    rooms,
    ...doorPaint(fin),
    windows: windowConfig(files),
  };
}

/** How picture files are read; without a reader, none are there. */
const folderAssetOf = (options: LoadOptions): FolderAsset =>
  options.folderAsset ?? (() => undefined);

/** Data URLs of the image bank's pictures, by id. */
function imageUrls(files: WorldFiles, asset: FolderAsset): Map<string, string> {
  const bank = files.setup.files.imageBank;
  const out = new Map<string, string>();
  if (bank === undefined) return out;
  for (const def of files.imageBank?.images ?? []) {
    const url = imageUrl(def, bank, asset);
    if (url !== undefined) out.set(def.id, url);
  }
  return out;
}

/** Options of {@link loadWorld}. */
export interface LoadOptions {
  /** Reads a file by its path in the world folder: picture files of the image bank. */
  readonly folderAsset?: FolderAsset;
  /** A file of the world folder that is there but not read yet (a song of the web build). */
  readonly laterAsset?: (path: string) => boolean;
  /** Reads a bundled asset (a GLB) by its path relative to the furnishing bank. */
  readonly asset: (path: string) => Uint8Array | undefined;
  readonly now: string;
  readonly appVersion: string;
  /** Check the office only on the start computers' floors; other floors on their first visit. */
  readonly lazyFloors?: boolean;
  /** The scenario played; its start room limits the start computers. */
  readonly scenario?: PlayedScenario;
}

/** A Challenge may have no start computer (SCR-1671). */
const isChallenge = (v: PlayedScenario | undefined): boolean => v?.challenge !== undefined;

/**
 * Loads a scenario's files (named by the file list), validates the floor plan, the schemas, the
 * cross-file rules and the office (footprints, approaches, reachability), and returns the playable
 * world or every problem found.
 */
function loadWorld(reader: FileReader, list: LoadList, options: LoadOptions): WorldLoad {
  const loaded = loadWorldFiles(reader, list);
  const check = loaded.blueprint === undefined ? undefined : validateBlueprint(loaded.blueprint);
  const planFile = loaded.files?.setup.files.blueprint ?? "blueprint";
  const planProblems: WorldProblem[] = (check?.problems ?? [])
    .filter((p) => p.severity === "error")
    .map((p) => ({ file: planFile, id: p.ids[0], message: formatProblem(p) }));
  const problems = [...loaded.problems, ...planProblems];
  const plan = check?.plan;
  if (!loaded.files || !plan || problems.length > 0) return { world: undefined, problems };
  const played = options.scenario;
  const startRoom = played?.player.startRoom;
  const own = forScenario(loaded.files, played);
  const files = played ? withPlayerName(own, played.player) : own;
  const test = isChallenge(played);
  problems.push(...checkWorld(files, indexPlan(plan), test));
  problems.push(...checkAssets(files, options.asset));
  problems.push(...checkPlayed(files, options.scenario));
  problems.push(...checkImages(files, folderAssetOf(options)));
  problems.push(...checkAudio(files, folderAssetOf(options), options.laterAsset));
  // The softlock check follows ids across files, so it needs them all to be right.
  if (problems.length === 0) problems.push(...checkAccess(files, plan, startRoom).filter(isError));
  if (problems.length > 0) return { world: undefined, problems };
  const layout = resolveLayout(files, plan);
  problems.push(...layout.problems);
  const base = compileBlueprint(plan, { now: options.now, appVersion: options.appVersion });
  const office = buildOffice(base, plan, files, layout.furnishings, {
    lazy: options.lazyFloors,
    computerOptional: test,
  });
  problems.push(...office.problems, ...checkStartRoom(files, office, options.scenario));
  if (problems.length > 0) return { world: undefined, problems };
  return {
    world: {
      files: greeting(files, played),
      peerBank: own.dialogueBank,
      plan,
      office,
      finishes: resolveFinishes(files),
      images: imageUrls(files, folderAssetOf(options)),
      rooms: explorableRooms(files, plan, startRoom),
      audio: clipBytes(files, folderAssetOf(options)),
      ...playedWith(files, played),
    },
    problems,
  };
}

/**
 * Every link between the files of a world (SCR-100): the package's files exist, and for each
 * scenario the schemas pass, every id one file names exists in the file it points to, rooms exist in
 * the blueprint and every GLB is there. The office (footprints, reachability) is not built, so a
 * layout that merely does not fit is not a broken link. A blueprint that cannot be read at all is
 * reported when a scenario needs it. Warnings (SCR-332) are in the list too. `asset` reads a GLB by its path in the world folder.
 */
export function checkReferences(
  packageFile: string,
  reader: FileReader,
  asset: (path: string) => Uint8Array | undefined,
): WorldProblem[] {
  const read = readPackage(packageFile, reader(packageFile), reader);
  const pkg = read.pkg;
  if (!pkg) return [...read.problems];
  const out: WorldProblem[] = [];
  if (reader(pkg.blueprint) === undefined) {
    out.push({ file: pkg.blueprint, id: undefined, message: "The file is missing." });
  }
  const seen = new Set<string>();
  const add = (list: readonly WorldProblem[], scenarioId: string): void => {
    for (const p of list) {
      const key = `${p.file}|${p.id ?? ""}|${p.message}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(
        pkg.scenarios.length > 1 ? { ...p, message: `${p.message} (scenario ${scenarioId})` } : p,
      );
    }
  };
  for (const v of pkg.scenarios) {
    const list = loadListOf(pkg, v);
    if (!list) continue;
    const loaded = loadWorldFiles(reader, list);
    add(loaded.problems, v.id);
    const check = loaded.blueprint === undefined ? undefined : validateBlueprint(loaded.blueprint);
    if (!loaded.files) continue;
    const popup = v.intro && { file: pkg.scenariosFile ?? packageFile, value: v.intro };
    add(checkWording(loaded.files, popup), v.id);
    if (!check?.plan) {
      add(
        [
          {
            file: pkg.blueprint,
            id: undefined,
            message: "The blueprint cannot be read, so room references cannot be checked.",
          },
        ],
        v.id,
      );
      continue;
    }
    const bankDir = dirOf(list.paths.furnishingBank);
    const files = forScenario(loaded.files, v);
    const links = checkWorld(files, indexPlan(check.plan), v.challenge !== undefined);
    add(
      [
        ...checkScenarioNames(loaded.files, pkg.scenarios),
        ...links,
        ...checkObjectives(files, v.id, v).map((p) => ({
          ...p,
          file: pkg.charactersFile ?? pkg.scenariosFile ?? packageFile,
        })),
        ...(links.length === 0 ? checkAccess(files, check.plan, v.startRoom) : []),
        ...checkAssets(loaded.files, (p) => asset(bankDir + p)),
        ...checkImages(loaded.files, asset),
        ...checkAudio(loaded.files, asset),
        ...checkMinimum(pkg, v, files).map((p) => ({
          ...p,
          file: pkg.scenariosFile ?? packageFile,
        })),
        ...checkCharacterStarts(pkg, v, files).map((p) => ({
          ...p,
          file: pkg.scenariosFile ?? packageFile,
        })),
      ],
      v.id,
    );
    add(checkRoomExists(pkg.scenariosFile ?? packageFile, v, check.plan), v.id);
  }
  return out;
}

/** `{title}` in a thought is the job of the scenario played. */
function withTitle(thoughts: Thoughts | undefined, title: string): Thoughts | undefined {
  if (!thoughts) return undefined;
  return JSON.parse(
    JSON.stringify(thoughts).replaceAll("{title}", () =>
      JSON.stringify(title || "new hire").slice(1, -1),
    ),
  ) as Thoughts;
}

/** The files with the player's first name in every greeting. */
function greeting(files: WorldFiles, played: PlayedScenario | undefined): WorldFiles {
  if (!played) return files;
  return { ...files, dialogueBank: greetByName(files.dialogueBank, played.player.firstName) };
}

/** The `scenario` of a loaded world: the character's name in its texts, its adjustments in `start`. */
function playedWith(files: WorldFiles, played: PlayedScenario | undefined) {
  if (!played) return {};
  return {
    scenario: {
      ...played,
      intro: withPlayerName(played.intro, played.player),
      thoughts: withPlayerName(withTitle(played.thoughts, played.player.title), played.player),
      start: startWith(played.start, played.adjust, files.rules.reputation),
    },
  };
}

/** A scenario's start room must be in the blueprint. */
function checkRoomExists(file: string, v: WorldScenario, plan: Blueprint): WorldProblem[] {
  const room = v.startRoom;
  if (
    !room ||
    plan.floors.some((f) => f.id === room.floorId && f.spaces.some((s) => s.id === room.spaceId))
  )
    return [];
  const message = `The start room "${room.floorId}/${room.spaceId}" is not in the blueprint.`;
  return [{ file, id: v.id, message }];
}

/** The starting values and objectives of the scenario played, when there is one. */
function checkPlayed(files: WorldFiles, v: PlayedScenario | undefined): WorldProblem[] {
  if (!v) return [];
  const below = startsBelow(files, v, v.characterId ?? v.id, v.adjust);
  return [...checkObjectives(files, v.id, v), ...(below ? [below] : [])];
}

/** The error of a character that would start below the scenario's minimum Reputation (SCR-1450). */
function startsBelow(
  files: WorldFiles,
  v: { readonly id: string; readonly start?: StartValues | undefined } & Pick<
    ScenarioRules,
    "minReputation"
  >,
  characterId: string,
  adjust: Parameters<typeof startWith>[1],
): WorldProblem | undefined {
  const min = v.minReputation;
  if (min === undefined) return undefined;
  const rules = files.rules.reputation;
  const starts = startWith(v.start, adjust, rules)?.reputation ?? rules.start;
  if (starts >= min) return undefined;
  const message = `Character "${characterId}" starts with Reputation ${String(starts)}, below the minimum of ${String(min)}.`;
  return { file: "scenarios", id: v.id, message };
}

/**
 * Warnings for a character whose adjustments decide Monday before it begins (SCR-620): a goal
 * already met, or a Reputation floor already broken, that the scenario alone does not.
 */
function checkCharacterStarts(
  pkg: WorldPackage,
  v: WorldScenario,
  files: WorldFiles,
): WorldProblem[] {
  const monday = v.objectives?.find((d) => d.day === "mon");
  if (!monday) return [];
  const rules = files.rules.reputation;
  const names = goalNames(files);
  const out: WorldProblem[] = [];
  const reputationOf = (start: StartValues | undefined) => start?.reputation ?? rules.start;
  for (const a of pkg.characters) {
    const start = startWith(v.start, a.adjust, rules);
    const warn = (message: string): void => {
      out.push({ file: "scenarios", id: v.id, message, severity: "warning" });
    };
    for (const g of [...monday.goals, ...monday.bonus]) {
      if (g.kind !== "reputation" && g.kind !== "social" && g.kind !== "social-low") continue;
      const value = (s: StartValues | undefined) =>
        g.kind === "reputation" ? reputationOf(s) : (s?.social?.[g.axis] ?? 0);
      const met = (n: number) => (g.kind === "social-low" ? n <= g.max : n >= g.min);
      if (met(value(start)) && !met(value(v.start)))
        warn(`Character "${a.id}" meets "${goalText(g, names)}" before Monday begins.`);
    }
    for (const l of monday.limits) {
      if (l.kind !== "reputation-floor") continue;
      if (reputationOf(start) < l.min && reputationOf(v.start) >= l.min)
        warn(`Character "${a.id}" starts Monday below the Reputation floor of ${String(l.min)}.`);
    }
  }
  return out;
}

/** An error for each character that would start below the scenario's minimum Reputation. */
function checkMinimum(pkg: WorldPackage, v: WorldScenario, files: WorldFiles): WorldProblem[] {
  return pkg.characters.flatMap((a) => startsBelow(files, v, a.id, a.adjust) ?? []);
}

/** A scenario's start room must hold a start computer (SCR-050). */
function checkStartRoom(
  files: WorldFiles,
  office: BuiltOffice,
  scenario: LoadOptions["scenario"],
): WorldProblem[] {
  const room = scenario?.player.startRoom;
  if (!scenario || !room) return [];
  // A Challenge without a computer starts at the blueprint's start point.
  if (scenario.challenge && office.starts.length === 0) return [];
  if (office.starts.some((s) => s.floorId === room.floorId && s.spaceId === room.spaceId))
    return [];
  return [
    {
      file: files.setup.files.furnishingLayout,
      id: scenario.id,
      message: `The start room "${room.floorId}/${room.spaceId}" has no starting point (canStart).`,
    },
  ];
}

/**
 * Loads a world folder through its `.world` package: reads the package, picks the scenario
 * (`scenarioId`, else the first) and loads it. Assets are read by their path in the folder.
 * A package without scenarios is a blueprint only and gives a problem here (open it as a plan).
 */
export function loadPackage(
  reader: FileReader,
  packageFile: string,
  options: Omit<LoadOptions, "scenario" | "asset"> & {
    readonly scenarioId?: string;
    /** The character played (SCR-620); left out, the scenario's own default. */
    readonly characterId?: string | undefined;
    /** Reads an asset by its path in the world folder (`lib/assets/chair.glb`). */
    readonly asset: (path: string) => Uint8Array | undefined;
  },
): WorldLoad {
  const read = readPackage(packageFile, reader(packageFile), reader);
  if (!read.pkg) return { world: undefined, problems: read.problems };
  const v = pickScenario(read.pkg, options.scenarioId);
  const list = v ? loadListOf(read.pkg, v) : undefined;
  const who = v ? pickCharacter(read.pkg, v, options.characterId) : undefined;
  if (!v || !list || !who) {
    return {
      world: undefined,
      problems: [{ file: packageFile, id: undefined, message: "The package has no scenarios." }],
    };
  }
  const bankDir = dirOf(list.paths.furnishingBank);
  return loadWorld(reader, list, {
    ...options,
    asset: (p) => options.asset(bankDir + p),
    folderAsset: options.asset,
    scenario: {
      id: v.id,
      characterId: who.id,
      adjust: who.adjust,
      player: playerOf(v, who),
      intro: v.intro,
      requires: v.requires,
      start: v.start,
      objectives: v.objectives,
      minReputation: v.minReputation,
      challenge: v.challenge,
      carryOver: v.carryOver,
      socialFrom: v.socialFrom,
      difficulty: v.difficulty,
      networkStep: v.networkStep,
      thoughts: mergeThoughts(read.pkg.thoughts, who.thoughts),
    },
  });
}

/** Every GLB must resolve, and every palette must be one of its asset's scenarios. */
function checkAssets(
  files: WorldFiles,
  asset: (path: string) => Uint8Array | undefined,
): WorldProblem[] {
  const out: WorldProblem[] = [];
  const scenarios = new Map<string, readonly string[]>();
  for (const d of files.furnishingBank.definitions) {
    const base = BASE_MODELS.get(d.modelKey ?? "");
    if (base) scenarios.set(d.id, base);
    if (d.assetPath === undefined) continue;
    const bytes = asset(d.assetPath);
    const problem = bytes ? glbProblem(bytes) : "is missing";
    if (!bytes || problem !== undefined) {
      out.push({
        file: files.setup.files.furnishingBank,
        id: d.id,
        message: `The asset "${d.assetPath}" ${problem ?? "is missing"}.`,
      });
    } else scenarios.set(d.id, glbVariants(bytes));
  }
  for (const p of files.furnishingLayout.placements) {
    const names = scenarios.get(p.furnishingId);
    if (p.paletteId !== undefined && names && !names.includes(p.paletteId)) {
      out.push({
        file: files.setup.files.furnishingLayout,
        id: p.id,
        message: `Unknown palette "${p.paletteId}".`,
      });
    }
  }
  return out;
}

/** True for a problem that stops saving and playing; false for a warning (SCR-332). */
export const isError = (p: WorldProblem): boolean => p.severity !== "warning";

/** One problem as a line: "file (id): message". */
export function formatWorldProblem(p: WorldProblem): string {
  return `${p.file}${p.id !== undefined ? ` (${p.id})` : ""}: ${p.message}`;
}
