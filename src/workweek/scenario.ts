import { checkImages, imageUrl, type FolderAsset } from "./images";
import { checkAudio, clipBytes } from "./audio";
import { compileBlueprint, formatProblem, validateBlueprint, type Blueprint } from "../plan";
import type { WindowConfig } from "../world";
import { checkAccess, explorableRooms } from "./access-check";
import { checkScenario, indexPlan } from "./check";
import { resolveLayout } from "./furnish";
import { glbProblem, glbVariants } from "./glb";
import { loadScenarioFiles, type FileReader } from "./load";
import { checkObjectives, goalNames, goalText, type VariantRules } from "./objectives";
import type { StartValues } from "./objective-schema";
import {
  dirOf,
  loadListOf,
  pickAvatar,
  pickVariant,
  playerOf,
  readPackage,
  startWith,
  withPlayerName,
  type AvatarAdjust,
  type LoadList,
  type PlayerIdentity,
  type ScenarioPackage,
  type ScenarioVariant,
  type VariantIntro,
} from "./package";
import { greetByName } from "./greeting";
import { mergeThoughts, type Thoughts } from "./thoughts";
import type { DialogueBank, ScenarioFiles, ScenarioProblem } from "./types";
import { buildScenarioWorld, windowConfig, type ScenarioWorld } from "./world";

/** Surface colors of one floor's rooms (docs/spec/04-scenario-format.md, "Building finishes"). */
export interface Finishes {
  readonly defaultFloor: string | undefined;
  readonly defaultWall: string | undefined;
  /** By `floorId/spaceId`. */
  readonly rooms: ReadonlyMap<string, { readonly floor?: string; readonly wall?: string }>;
  /** Door leaf colors by door id (SCR-975). */
  readonly doors: ReadonlyMap<string, string>;
  readonly defaultDoor: string | undefined;
  /** Procedural and manual windows (SCR-180). */
  readonly windows: WindowConfig;
}

/** A loaded, validated Work Week scenario. */
export interface Scenario {
  readonly files: ScenarioFiles;
  /** The dialogue bank before any name is filled in, for coworkers greeting each other. */
  readonly peerBank: DialogueBank;
  readonly plan: Blueprint;
  readonly world: ScenarioWorld;
  readonly finishes: Finishes;
  /** The image bank's pictures as data URLs, by image id (SCR-550). */
  readonly images: ReadonlyMap<string, string>;
  /** The rooms of each floor the player can ever be in, for the discovery bar (SCR-1075). */
  readonly rooms: ReadonlyMap<string, readonly string[]>;
  /** The audio clips whose files are there, by clip id (SCR-820). */
  readonly audio: ReadonlyMap<string, Uint8Array>;
  /** Web build only: clips that are files beside the page, by clip id (SCR-1280). */
  readonly songs?: ReadonlyMap<string, string>;
  /** The variant played (SCR-050): its id and the player's identity. */
  readonly variant?: PlayedVariant;
}

/** The parts of a variant a run uses. */
export interface PlayedVariant extends VariantRules {
  readonly id: string;
  /** The avatar played, when the run comes from a package. */
  readonly avatarId?: string;
  /** The avatar's adjustments to the starting values; already in `start` once loaded. */
  readonly adjust?: AvatarAdjust | undefined;
  readonly player: PlayerIdentity;
  /** Help cooldown in in-game hours (1 to 8). */
  readonly helpCooldownHours?: number;
  readonly intro?: VariantIntro | undefined;
  /** The variant to beat before this one can be started (SCR-1511). */
  readonly requires?: string | undefined;
}

/** Result of {@link loadScenario}. */
export interface ScenarioLoad {
  /** Present when there are no problems (warnings do not count). */
  readonly scenario: Scenario | undefined;
  readonly problems: readonly ScenarioProblem[];
}

/** Door leaf colors (SCR-975). */
function doorPaint(fin: ScenarioFiles["finishes"]): Pick<Finishes, "doors" | "defaultDoor"> {
  return {
    doors: new Map((fin?.doorColors ?? []).map((d) => [d.connectionId, d.color])),
    defaultDoor: fin?.defaultDoorColor,
  };
}

/** Room colors: the room preset's field, then the default preset's, then the renderer's. */
export function resolveFinishes(files: ScenarioFiles): Finishes {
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
function imageUrls(files: ScenarioFiles, asset: FolderAsset): Map<string, string> {
  const bank = files.setup.files.imageBank;
  const out = new Map<string, string>();
  if (bank === undefined) return out;
  for (const def of files.imageBank?.images ?? []) {
    const url = imageUrl(def, bank, asset);
    if (url !== undefined) out.set(def.id, url);
  }
  return out;
}

/** Options of {@link loadScenario}. */
export interface LoadOptions {
  /** Reads a file by its path in the scenario folder: picture files of the image bank. */
  readonly folderAsset?: FolderAsset;
  /** Reads a bundled asset (a GLB) by its path relative to the furnishing bank. */
  readonly asset: (path: string) => Uint8Array | undefined;
  readonly now: string;
  readonly appVersion: string;
  /** Check the world only on the start computers' floors; other floors on their first visit. */
  readonly lazyFloors?: boolean;
  /** The variant played; its start room limits the start computers. */
  readonly variant?: PlayedVariant;
}

/**
 * Loads a variant's files (named by the file list), validates the floor plan, the schemas, the
 * cross-file rules and the world (footprints, approaches, reachability), and returns the playable
 * scenario or every problem found.
 */
export function loadScenario(
  reader: FileReader,
  list: LoadList,
  options: LoadOptions,
): ScenarioLoad {
  const loaded = loadScenarioFiles(reader, list);
  const check = loaded.blueprint === undefined ? undefined : validateBlueprint(loaded.blueprint);
  const planFile = loaded.files?.setup.files.blueprint ?? "blueprint";
  const planProblems: ScenarioProblem[] = (check?.problems ?? [])
    .filter((p) => p.severity === "error")
    .map((p) => ({ file: planFile, id: p.ids[0], message: formatProblem(p) }));
  const problems = [...loaded.problems, ...planProblems];
  const plan = check?.plan;
  if (!loaded.files || !plan || problems.length > 0) return { scenario: undefined, problems };
  const played = options.variant;
  const startRoom = played?.player.startRoom;
  const files = played ? withPlayerName(loaded.files, played.player) : loaded.files;
  problems.push(...checkScenario(files, indexPlan(plan)), ...checkAssets(files, options.asset));
  problems.push(...checkPlayed(files, options.variant));
  problems.push(...checkImages(files, folderAssetOf(options)));
  problems.push(...checkAudio(files, folderAssetOf(options)));
  // The softlock check follows ids across files, so it needs them all to be right.
  if (problems.length === 0) problems.push(...checkAccess(files, plan, startRoom).filter(isError));
  if (problems.length > 0) return { scenario: undefined, problems };
  const layout = resolveLayout(files, plan);
  problems.push(...layout.problems);
  const base = compileBlueprint(plan, { now: options.now, appVersion: options.appVersion });
  const world = buildScenarioWorld(base, plan, files, layout.furnishings, options.lazyFloors);
  problems.push(...world.problems, ...checkStartRoom(files, world, options.variant));
  if (problems.length > 0) return { scenario: undefined, problems };
  return {
    scenario: {
      files: greeting(files, played),
      peerBank: loaded.files.dialogueBank,
      plan,
      world,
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
 * Every link between the files of a scenario (SCR-100): the package's files exist, and for each
 * variant the schemas pass, every id one file names exists in the file it points to, rooms exist in
 * the blueprint and every GLB is there. The world (footprints, reachability) is not built, so a
 * layout that merely does not fit is not a broken link. A blueprint that cannot be read at all is
 * reported when a variant needs it. Warnings (SCR-332) are in the list too. `asset` reads a GLB by its path in the scenario folder.
 */
export function checkReferences(
  packageFile: string,
  reader: FileReader,
  asset: (path: string) => Uint8Array | undefined,
): ScenarioProblem[] {
  const read = readPackage(packageFile, reader(packageFile), reader);
  const pkg = read.pkg;
  if (!pkg) return [...read.problems];
  const out: ScenarioProblem[] = [];
  if (reader(pkg.blueprint) === undefined) {
    out.push({ file: pkg.blueprint, id: undefined, message: "The file is missing." });
  }
  const seen = new Set<string>();
  const add = (list: readonly ScenarioProblem[], variantId: string): void => {
    for (const p of list) {
      const key = `${p.file}|${p.id ?? ""}|${p.message}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(
        pkg.variants.length > 1 ? { ...p, message: `${p.message} (variant ${variantId})` } : p,
      );
    }
  };
  for (const v of pkg.variants) {
    const list = loadListOf(pkg, v);
    if (!list) continue;
    const loaded = loadScenarioFiles(reader, list);
    add(loaded.problems, v.id);
    const check = loaded.blueprint === undefined ? undefined : validateBlueprint(loaded.blueprint);
    if (!loaded.files) continue;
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
    const links = checkScenario(loaded.files, indexPlan(check.plan));
    add(
      [
        ...links,
        ...checkObjectives(loaded.files, v.id, v).map((p) => ({
          ...p,
          file: pkg.avatarsFile ?? pkg.variantsFile ?? packageFile,
        })),
        ...(links.length === 0 ? checkAccess(loaded.files, check.plan, v.startRoom) : []),
        ...checkAssets(loaded.files, (p) => asset(bankDir + p)),
        ...checkImages(loaded.files, asset),
        ...checkAudio(loaded.files, asset),
        ...checkMinimum(pkg, v, loaded.files).map((p) => ({
          ...p,
          file: pkg.variantsFile ?? packageFile,
        })),
        ...checkAvatarStarts(pkg, v, loaded.files).map((p) => ({
          ...p,
          file: pkg.variantsFile ?? packageFile,
        })),
      ],
      v.id,
    );
    add(checkRoomExists(pkg.variantsFile ?? packageFile, v, check.plan), v.id);
  }
  return out;
}

/** `{title}` in a thought is the job of the variant played. */
function withTitle(thoughts: Thoughts | undefined, title: string): Thoughts | undefined {
  if (!thoughts) return undefined;
  return JSON.parse(
    JSON.stringify(thoughts).replaceAll("{title}", () =>
      JSON.stringify(title || "new hire").slice(1, -1),
    ),
  ) as Thoughts;
}

/** The files with the player's first name in every greeting. */
function greeting(files: ScenarioFiles, played: PlayedVariant | undefined): ScenarioFiles {
  if (!played) return files;
  return { ...files, dialogueBank: greetByName(files.dialogueBank, played.player.firstName) };
}

/** The `variant` of a loaded scenario: the avatar's name in its texts, its adjustments in `start`. */
function playedWith(files: ScenarioFiles, played: PlayedVariant | undefined) {
  if (!played) return {};
  return {
    variant: {
      ...played,
      intro: withPlayerName(played.intro, played.player),
      thoughts: withPlayerName(withTitle(played.thoughts, played.player.title), played.player),
      start: startWith(played.start, played.adjust, files.rules.reputation),
    },
  };
}

/** A variant's start room must be in the blueprint. */
function checkRoomExists(file: string, v: ScenarioVariant, plan: Blueprint): ScenarioProblem[] {
  const room = v.startRoom;
  if (
    !room ||
    plan.floors.some((f) => f.id === room.floorId && f.spaces.some((s) => s.id === room.spaceId))
  )
    return [];
  const message = `The start room "${room.floorId}/${room.spaceId}" is not in the blueprint.`;
  return [{ file, id: v.id, message }];
}

/** The starting values and objectives of the variant played, when there is one. */
function checkPlayed(files: ScenarioFiles, v: PlayedVariant | undefined): ScenarioProblem[] {
  if (!v) return [];
  const below = startsBelow(files, v, v.avatarId ?? v.id, v.adjust);
  return [...checkObjectives(files, v.id, v), ...(below ? [below] : [])];
}

/** The error of an avatar that would start below the variant's minimum Reputation (SCR-1450). */
function startsBelow(
  files: ScenarioFiles,
  v: { readonly id: string; readonly start?: StartValues | undefined } & Pick<
    VariantRules,
    "minReputation"
  >,
  avatarId: string,
  adjust: Parameters<typeof startWith>[1],
): ScenarioProblem | undefined {
  const min = v.minReputation;
  if (min === undefined) return undefined;
  const rules = files.rules.reputation;
  const starts = startWith(v.start, adjust, rules)?.reputation ?? rules.start;
  if (starts >= min) return undefined;
  const message = `Avatar "${avatarId}" starts with Reputation ${String(starts)}, below the minimum of ${String(min)}.`;
  return { file: "variants", id: v.id, message };
}

/**
 * Warnings for an avatar whose adjustments decide Monday before it begins (SCR-620): a goal
 * already met, or a Reputation floor already broken, that the variant alone does not.
 */
function checkAvatarStarts(
  pkg: ScenarioPackage,
  v: ScenarioVariant,
  files: ScenarioFiles,
): ScenarioProblem[] {
  const monday = v.objectives?.find((d) => d.day === "mon");
  if (!monday) return [];
  const rules = files.rules.reputation;
  const names = goalNames(files);
  const out: ScenarioProblem[] = [];
  const reputationOf = (start: StartValues | undefined) => start?.reputation ?? rules.start;
  for (const a of pkg.avatars) {
    const start = startWith(v.start, a.adjust, rules);
    const warn = (message: string): void => {
      out.push({ file: "variants", id: v.id, message, severity: "warning" });
    };
    for (const g of [...monday.goals, ...monday.bonus]) {
      if (g.kind !== "reputation" && g.kind !== "social") continue;
      const value = (s: StartValues | undefined) =>
        g.kind === "reputation" ? reputationOf(s) : (s?.social?.[g.axis] ?? 0);
      if (value(start) >= g.min && value(v.start) < g.min)
        warn(`Avatar "${a.id}" meets "${goalText(g, names)}" before Monday begins.`);
    }
    for (const l of monday.limits) {
      if (l.kind !== "reputation-floor") continue;
      if (reputationOf(start) < l.min && reputationOf(v.start) >= l.min)
        warn(`Avatar "${a.id}" starts Monday below the Reputation floor of ${String(l.min)}.`);
    }
  }
  return out;
}

/** An error for each avatar that would start below the variant's minimum Reputation. */
function checkMinimum(
  pkg: ScenarioPackage,
  v: ScenarioVariant,
  files: ScenarioFiles,
): ScenarioProblem[] {
  return pkg.avatars.flatMap((a) => startsBelow(files, v, a.id, a.adjust) ?? []);
}

/** A variant's start room must hold a start computer (SCR-050). */
function checkStartRoom(
  files: ScenarioFiles,
  world: ScenarioWorld,
  variant: LoadOptions["variant"],
): ScenarioProblem[] {
  const room = variant?.player.startRoom;
  if (!variant || !room) return [];
  if (world.starts.some((s) => s.floorId === room.floorId && s.spaceId === room.spaceId)) return [];
  return [
    {
      file: files.setup.files.furnishingLayout,
      id: variant.id,
      message: `The start room "${room.floorId}/${room.spaceId}" has no start computer (canStart).`,
    },
  ];
}

/**
 * Loads a scenario folder through its `.scnr` package: reads the package, picks the variant
 * (`variantId`, else the first) and loads it. Assets are read by their path in the folder.
 * A package without variants is a blueprint only and gives a problem here (open it as a plan).
 */
export function loadPackage(
  reader: FileReader,
  packageFile: string,
  options: Omit<LoadOptions, "variant" | "asset"> & {
    readonly variantId?: string;
    /** The avatar played (SCR-620); left out, the variant's own default. */
    readonly avatarId?: string | undefined;
    /** Reads an asset by its path in the scenario folder (`lib/assets/chair.glb`). */
    readonly asset: (path: string) => Uint8Array | undefined;
  },
): ScenarioLoad {
  const read = readPackage(packageFile, reader(packageFile), reader);
  if (!read.pkg) return { scenario: undefined, problems: read.problems };
  const v = pickVariant(read.pkg, options.variantId);
  const list = v ? loadListOf(read.pkg, v) : undefined;
  const who = v ? pickAvatar(read.pkg, v, options.avatarId) : undefined;
  if (!v || !list || !who) {
    return {
      scenario: undefined,
      problems: [{ file: packageFile, id: undefined, message: "The package has no variants." }],
    };
  }
  const bankDir = dirOf(list.paths.furnishingBank);
  return loadScenario(reader, list, {
    ...options,
    asset: (p) => options.asset(bankDir + p),
    folderAsset: options.asset,
    variant: {
      id: v.id,
      avatarId: who.id,
      adjust: who.adjust,
      player: playerOf(v, who),
      helpCooldownHours: v.helpCooldownHours,
      intro: v.intro,
      requires: v.requires,
      start: v.start,
      objectives: v.objectives,
      minReputation: v.minReputation,
      carryOver: v.carryOver,
      thoughts: mergeThoughts(read.pkg.thoughts, who.thoughts),
    },
  });
}

/** Every GLB must resolve, and every palette must be one of its asset's variants. */
function checkAssets(
  files: ScenarioFiles,
  asset: (path: string) => Uint8Array | undefined,
): ScenarioProblem[] {
  const out: ScenarioProblem[] = [];
  const variants = new Map<string, readonly string[]>();
  for (const d of files.furnishingBank.definitions) {
    if (d.assetPath === undefined) continue;
    const bytes = asset(d.assetPath);
    const problem = bytes ? glbProblem(bytes) : "is missing";
    if (!bytes || problem !== undefined) {
      out.push({
        file: files.setup.files.furnishingBank,
        id: d.id,
        message: `The asset "${d.assetPath}" ${problem ?? "is missing"}.`,
      });
    } else variants.set(d.id, glbVariants(bytes));
  }
  for (const p of files.furnishingLayout.placements) {
    const names = variants.get(p.furnishingId);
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
export const isError = (p: ScenarioProblem): boolean => p.severity !== "warning";

/** One problem as a line: "file (id): message". */
export function formatScenarioProblem(p: ScenarioProblem): string {
  return `${p.file}${p.id !== undefined ? ` (${p.id})` : ""}: ${p.message}`;
}
