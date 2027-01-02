import type { StyleId } from "../../core";
import { dayCount } from "../../workweek";
import {
  CHARACTERS_FORMAT,
  isPackageFile,
  packageName,
  readPackage,
  type WorldPackage,
  scenarioLabel,
  DIFFICULTIES,
} from "../../workweek";
import { checkJson } from "../plans/JsonEditor";
import { FORMATS } from "./formats";
import { SLOTS } from "./slots";
import { metaFileOf, readMeta, type WorldMeta } from "./meta";

/** The parts a world can have (human feedback 13/14, SCR-036). */
export type ElementId =
  | "blueprint"
  | "furnishings"
  | "finishes"
  | "people"
  | "dialogue"
  | "tasks"
  | "schedule"
  | "rules"
  | "quizzes"
  | "audio";

/** The classes of built-in worlds, each a folder under `content/`. */
export const SHELVES = ["tutorial", "story", "challenge"] as const;
/** One class of built-in world. */
export type Shelf = (typeof SHELVES)[number];

/**
 * Where a world comes from: `preset` (shipped in `content/tutorial/` or `content/story/`,
 * read-only) or `user` (yours).
 */
export type WorldSource = "preset" | "user";

/** Where one of your worlds is kept: a file in `content/user/`, or this browser. */
type WorldLocation = "disk" | "browser";

/** How big a world is: lines of its JSON files, and bytes of every file in it. */
interface WorldSize {
  readonly lines: number;
  readonly bytes: number;
}

/** Column order of the world table: label and the file formats that make up each element. */
export const ELEMENTS: readonly {
  readonly id: ElementId;
  readonly label: string;
  readonly formats: readonly string[];
}[] = [
  { id: "blueprint", label: "Blueprint", formats: ["9to5-blueprint"] },
  {
    id: "furnishings",
    label: "Furnishings",
    formats: ["9to5-furnishing-bank", "9to5-furnishing-layout"],
  },
  {
    id: "finishes",
    label: "Finishes",
    formats: [
      "9to5-building-finishes",
      "9to5-decoration-bank",
      "9to5-picture-layout",
      "9to5-image-bank",
    ],
  },
  { id: "people", label: "People", formats: ["9to5-people-bank"] },
  {
    id: "dialogue",
    label: "Dialogue",
    formats: ["9to5-dialogue-bank", "9to5-question-bank"],
  },
  { id: "tasks", label: "Tasks", formats: ["9to5-task-bank"] },
  {
    id: "schedule",
    label: "Schedule",
    formats: ["9to5-schedule-bank", "9to5-player-schedule-setup"],
  },
  {
    id: "rules",
    label: "Rules",
    formats: [
      "9to5-gameplay-rules",
      "9to5-access",
      "9to5-endings",
      "9to5-collectibles",
      "9to5-perks",
    ],
  },
  {
    id: "quizzes",
    label: "Quizzes & minigames",
    formats: ["9to5-trivia-bank", "9to5-puzzle-bank"],
  },
  { id: "audio", label: "Audio", formats: ["9to5-audio-bank", "9to5-sound-layout"] },
];

/** A preset's building (a compiled BuildingSpec) stands in for a floor plan spec. */
const BUILDING_FILE = "building.json";

/** One file of an element: present in the folder or only named by the setup. */
interface ElementFile {
  readonly name: string;
  readonly present: boolean;
}

/** Whether a world has an element, and the files that make it up. */
interface ElementState {
  readonly id: ElementId;
  readonly present: boolean;
  readonly files: readonly ElementFile[];
}

/** The two file groups the Play lobby counts, as the World Editor's tabs name them. */
export type CountGroup = "manifest" | "library";

/** How many of a group's possible files a world has, and the names of those it lacks. */
interface GroupCount {
  readonly have: number;
  readonly total: number;
  readonly missing: readonly string[];
}

/** A world row: what it is, what it has, and what is missing. */
export interface WorldSummary {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly source: WorldSource;
  /** Where your own world is kept; absent for a built-in one. */
  readonly location?: WorldLocation;
  readonly size?: WorldSize;
  /** The class of a built-in world, from its folder under `content/` (SCR-600, SCR-1531). */
  readonly shelf: Shelf;
  readonly floors: number | undefined;
  /** How many days it is played (SCR-1585); undefined without a setup to play. */
  readonly days: number | undefined;
  /** The blueprint's building name, when it gives one. */
  readonly building?: string;
  /** The `.world` has scenarios (setups); without them only the blueprint can be played. */
  readonly hasSetup: boolean;
  /** The scenarios of the `.world` (id and job title), in file order. */
  readonly scenarios: readonly { readonly id: string; readonly name: string }[];
  /** The ratings of its scenarios added up (easy 1 to extreme 4); 0 when none is rated. */
  readonly difficulty: number;
  /** The rendering style the world is made in, when it names one. */
  readonly style?: StyleId;
  /** Ids of the things to find in any scenario (SCR-1071). */
  readonly collectibles: readonly string[];
  /** Ids of the people who can be networked with (SCR-2670). */
  readonly networkable: readonly string[];
  /** The characters of the `.world` (id and name), in file order. */
  readonly characters: readonly { readonly id: string; readonly name: string }[];
  readonly elements: Readonly<Record<ElementId, ElementState>>;
  readonly counts: Readonly<Record<CountGroup, GroupCount>>;
  /** Every JSON file of the world, by name. */
  readonly files: readonly string[];
  /** The metadata fields of the `.world` (empty when the file is missing). */
  readonly meta: Partial<WorldMeta>;
  /** Problems found in the `.world`, for the viewer. */
  readonly metaProblems: readonly string[];
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The `format` of a parsed document, or "" when it has none. */
function formatOf(doc: unknown): string {
  return isObject(doc) && typeof doc.format === "string" ? doc.format : "";
}

/** "full-world-test" becomes "Full World Test". */
function prettyName(id: string): string {
  const last = id.slice(id.lastIndexOf("/") + 1);
  return last
    .split(/[-_]+/)
    .filter((w) => w !== "")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

const PUZZLE_FORMAT = "9to5-puzzle-bank";

type LibKey =
  | "furnishingBank"
  | "decorationBank"
  | "imageBank"
  | "audioBank"
  | "peopleBank"
  | "dialogueBank"
  | "questionBank"
  | "triviaBank"
  | "taskBank"
  | "scheduleBank"
  | "puzzleBanks";
type CfgKey =
  | "setup"
  | "furnishingLayout"
  | "playerSchedule"
  | "rules"
  | "finishes"
  | "pictures"
  | "sounds"
  | "access"
  | "endings"
  | "collectibles"
  | "perks";

/** Which Library and Manifest entries of a `.world` make up each element. */
const ELEMENT_FILES: Readonly<
  Record<Exclude<ElementId, "blueprint">, readonly [readonly LibKey[], readonly CfgKey[]]>
> = {
  furnishings: [["furnishingBank"], ["furnishingLayout"]],
  finishes: [
    ["decorationBank", "imageBank"],
    ["finishes", "pictures"],
  ],
  people: [["peopleBank"], []],
  dialogue: [["dialogueBank", "questionBank"], []],
  tasks: [["taskBank"], []],
  schedule: [["scheduleBank"], ["playerSchedule"]],
  rules: [[], ["rules", "access", "endings", "collectibles", "perks"]],
  quizzes: [["triviaBank", "puzzleBanks"], []],
  audio: [["audioBank"], ["sounds"]],
};

/** The files a package names for an element (every scenario's Manifest elements together). */
function namedFiles(pkg: WorldPackage, id: ElementId): readonly string[] {
  if (id === "blueprint") return [pkg.blueprint];
  const [libKeys, cfgKeys] = ELEMENT_FILES[id];
  const out: string[] = [];
  for (const k of libKeys) {
    const v = pkg.library?.[k];
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) out.push(...v.map((p) => p.file));
  }
  for (const v of pkg.scenarios) {
    for (const k of cfgKeys) {
      const path = v.config[k];
      if (path !== undefined) out.push(path);
    }
  }
  return [...new Set(out)];
}

/** The package entry that names each format's file (the scenarios file has its own field). */
const LIB_KEY: Readonly<Record<string, LibKey>> = {
  "9to5-furnishing-bank": "furnishingBank",
  "9to5-decoration-bank": "decorationBank",
  "9to5-image-bank": "imageBank",
  "9to5-audio-bank": "audioBank",
  "9to5-people-bank": "peopleBank",
  "9to5-dialogue-bank": "dialogueBank",
  "9to5-question-bank": "questionBank",
  "9to5-task-bank": "taskBank",
  "9to5-schedule-bank": "scheduleBank",
  "9to5-trivia-bank": "triviaBank",
  "9to5-puzzle-bank": "puzzleBanks",
};
const CFG_KEY: Readonly<Record<string, CfgKey>> = {
  "9to5-setup": "setup",
  "9to5-furnishing-layout": "furnishingLayout",
  "9to5-player-schedule-setup": "playerSchedule",
  "9to5-gameplay-rules": "rules",
  "9to5-building-finishes": "finishes",
  "9to5-picture-layout": "pictures",
  "9to5-sound-layout": "sounds",
  "9to5-access": "access",
  "9to5-endings": "endings",
  "9to5-collectibles": "collectibles",
  "9to5-perks": "perks",
};

/** The files the package names for one format. */
function filesOfFormat(pkg: WorldPackage, format: string): readonly string[] {
  const lib = LIB_KEY[format];
  if (lib !== undefined) {
    const v = pkg.library?.[lib];
    if (typeof v === "string") return [v];
    return Array.isArray(v) ? v.map((p) => p.file) : [];
  }
  const cfg = CFG_KEY[format];
  if (format === CHARACTERS_FORMAT)
    return pkg.charactersFile === undefined ? [] : [pkg.charactersFile];
  if (cfg === undefined) return pkg.scenariosFile === undefined ? [] : [pkg.scenariosFile];
  return pkg.scenarios.flatMap((v) => v.config[cfg] ?? []);
}

/**
 * Counts a group's files: one possible file per format of the group. With a package the file must
 * be named and there; without one, any file of the format counts.
 */
function countGroup(
  group: CountGroup,
  pkg: WorldPackage | undefined,
  files: ReadonlyMap<string, unknown>,
): GroupCount {
  const formats = FORMATS.filter((f) => f.group === group);
  const found = new Set([...files.values()].map(formatOf));
  const has = (format: string): boolean => {
    if (!pkg) return found.has(format);
    // A version 2 scenarios file holds the characters itself.
    if (format === CHARACTERS_FORMAT && pkg.charactersFile === undefined)
      return pkg.characters.length > 0;
    const named = filesOfFormat(pkg, format);
    // Minigame levels are built in, so a world with none of its own lacks nothing (SCR-2200).
    if (named.length === 0) return format === PUZZLE_FORMAT;
    return named.every((n) => files.has(n));
  };
  const missing = formats.filter((f) => !has(f.format)).map((f) => f.label);
  return { have: formats.length - missing.length, total: formats.length, missing };
}

/** The `.world` file name of a folder's files: `<folder>.world`, else the only one at the top. */
function packageFileIn(id: string, files: ReadonlyMap<string, unknown>): string {
  const own = packageName(id);
  return files.has(own) ? own : ([...files.keys()].find(isPackageFile) ?? own);
}

function elementState(
  el: (typeof ELEMENTS)[number],
  pkg: WorldPackage | undefined,
  files: ReadonlyMap<string, unknown>,
): ElementState {
  const named = pkg ? namedFiles(pkg, el.id) : undefined;
  const isBlueprintFile = (name: string, d: unknown): boolean =>
    el.id === "blueprint" && name === BUILDING_FILE && isObject(d);
  const list: ElementFile[] =
    named !== undefined
      ? named.map((name) => ({ name, present: files.has(name) }))
      : [...files]
          .filter(([name, d]) => el.formats.includes(formatOf(d)) || isBlueprintFile(name, d))
          .map(([name]) => ({ name, present: true }));
  return { id: el.id, present: list.length > 0 && list.every((f) => f.present), files: list };
}

/** How many days a world with a setup is played (SCR-1585). */
function playedDays(pkg: WorldPackage | undefined): number | undefined {
  return pkg?.scenarios.length ? dayCount(pkg) : undefined;
}

/** Floor count and building name of the first present floor plan file. */
function planInfo(
  blueprint: ElementState,
  files: ReadonlyMap<string, unknown>,
): { floors: number | undefined; title: string | undefined; building: { building?: string } } {
  const name = blueprint.files.find((f) => f.present)?.name;
  const plan = name === undefined ? undefined : files.get(name);
  if (!isObject(plan)) return { floors: undefined, title: undefined, building: {} };
  const building = isObject(plan.building) ? plan.building : undefined;
  return {
    floors: Array.isArray(plan.floors) ? plan.floors.length : undefined,
    title: typeof building?.name === "string" ? building.name : undefined,
    building: typeof building?.name === "string" ? { building: building.name } : {},
  };
}

/** The folder's package, its metadata, and what is wrong with it (metadata first). */
function packageInfo(
  id: string,
  files: ReadonlyMap<string, unknown>,
): { pkg: WorldPackage | undefined; meta: Partial<WorldMeta>; problems: string[] } {
  const pkgFile = packageFileIn(id, files);
  const pkgDoc = files.get(pkgFile);
  const read = pkgDoc === undefined ? undefined : readPackage(pkgFile, pkgDoc, (n) => files.get(n));
  const metaRead = readMeta(pkgDoc);
  const problems =
    metaRead.problems.length > 0
      ? [...metaRead.problems]
      : (read?.problems ?? []).map((p) => `${p.id ? `${p.id}: ` : ""}${p.message}`);
  return { pkg: read?.pkg, meta: metaRead.meta, problems };
}

const styleOf = (pkg: WorldPackage | undefined): { style?: StyleId } =>
  pkg?.style ? { style: pkg.style } : {};

function totalDifficulty(pkg: WorldPackage | undefined): number {
  const ranks = pkg?.scenarios.map((v) =>
    v.difficulty ? DIFFICULTIES.indexOf(v.difficulty) + 1 : 0,
  );
  return ranks?.reduce((sum, rank) => sum + rank, 0) ?? 0;
}

/** The ids of everything to find, read leniently: a broken file counts for nothing. */
function collectibleIds(
  pkg: WorldPackage | undefined,
  files: ReadonlyMap<string, unknown>,
): string[] {
  const paths = pkg?.scenarios.flatMap((v) => v.config.collectibles ?? []) ?? [];
  const ids = paths.flatMap((path) => {
    const doc = files.get(path) as { sets?: { items?: { id?: unknown }[] }[] } | undefined;
    const sets = Array.isArray(doc?.sets) ? doc.sets : [];
    return sets.flatMap((s) => (Array.isArray(s.items) ? s.items.map((i) => i.id) : []));
  });
  return [...new Set(ids.filter((id) => typeof id === "string"))];
}

/** The people of the bank with a `network` entry who work in a scenario (SCR-2670). */
function networkableIds(
  pkg: WorldPackage | undefined,
  files: ReadonlyMap<string, unknown>,
): string[] {
  interface Bank {
    people?: { id?: unknown; network?: unknown }[];
  }
  interface Setup {
    npcPlacements?: { personId?: unknown }[];
  }
  const bank = files.get(pkg?.library?.peopleBank ?? "") as Bank | undefined;
  const placed = new Set(
    (pkg?.scenarios ?? []).flatMap((v) => {
      const setup = files.get(v.config.setup) as Setup | undefined;
      return (setup?.npcPlacements ?? []).map((c) => c.personId);
    }),
  );
  return (bank?.people ?? []).flatMap((p) =>
    p.network && typeof p.id === "string" && placed.has(p.id) ? [p.id] : [],
  );
}

/**
 * Works out which elements a world folder has. With a valid `.world` the package names each
 * element's files, so a named file that is not there counts as missing; without one, an element
 * is present when a file of its format is. `files` maps paths in the folder to parsed JSON.
 */
export function summarizeWorld(args: {
  readonly id: string;
  readonly name?: string;
  readonly description?: string;
  readonly source: WorldSource;
  /** The class of a built-in world; a test when left out. */
  readonly shelf?: Shelf | undefined;
  readonly files: ReadonlyMap<string, unknown>;
  /** Files that are not valid JSON, by path (SCR-131): listed, and named in the problems. */
  readonly raw?: ReadonlyMap<string, string>;
}): WorldSummary {
  const { files } = args;
  const raw = args.raw ?? new Map<string, string>();
  const { pkg, meta, problems: found } = packageInfo(args.id, files);
  const problems = [
    ...found,
    ...[...raw].map(([name, text]) => {
      const v = checkJson(text);
      return `${name} is not valid JSON${v.ok ? "" : `: ${v.message}`}`;
    }),
  ];
  const elements = {} as Record<ElementId, ElementState>;
  for (const el of ELEMENTS) elements[el.id] = elementState(el, pkg, files);
  const { floors, title, building } = planInfo(elements.blueprint, files);
  return {
    id: args.id,
    name: args.name ?? meta.name ?? prettyName(args.id),
    description: args.description ?? meta.description ?? title ?? "",
    source: args.source,
    shelf: args.shelf ?? "tutorial",
    floors,
    days: playedDays(pkg),
    ...building,
    hasSetup: (pkg?.scenarios.length ?? 0) > 0,
    scenarios: pkg?.scenarios.map((v) => ({ id: v.id, name: scenarioLabel(v) })) ?? [],
    difficulty: totalDifficulty(pkg),
    ...styleOf(pkg),
    characters: pkg?.characters.map((a) => ({ id: a.id, name: a.name })) ?? [],
    collectibles: collectibleIds(pkg, files),
    networkable: networkableIds(pkg, files),
    elements,
    counts: {
      manifest: countGroup("manifest", pkg, files),
      library: countGroup("library", pkg, files),
    },
    files: [...new Set([...files.keys(), ...raw.keys()])].sort(),
    meta,
    metaProblems: problems,
  };
}

/** Where a file sits in the World Editor: the floor plan, Setup or the Library of banks. */
type FileGroup = "blueprint" | "setup" | "library";

/** The file formats that are banks: the repository of things the setup draws on. */
const BANK_FORMATS: ReadonlySet<string> = new Set([
  "9to5-image-bank",
  "9to5-audio-bank",
  "9to5-furnishing-bank",
  "9to5-decoration-bank",
  "9to5-people-bank",
  "9to5-dialogue-bank",
  "9to5-question-bank",
  "9to5-task-bank",
  "9to5-schedule-bank",
  "9to5-trivia-bank",
  "9to5-puzzle-bank",
]);

/** The viewer's three file lists for a world (SCR-045). */
export interface FileLayout {
  readonly blueprint: string | undefined;
  /** The `.world`, `cfg/setup.json`, then the files that say how the banks are used. */
  readonly setup: readonly string[];
  /** One bank per file. */
  readonly library: readonly string[];
  /** Files the world lacks that still get an empty tab: path to format (SCR-471). */
  readonly blanks: ReadonlyMap<string, string>;
}

/** The group of each file a package names: blueprint, library banks, Manifest elements. */
function rolesOf(pkg: WorldPackage): Map<string, FileGroup> {
  const roles = new Map<string, FileGroup>([[pkg.blueprint, "blueprint"]]);
  if (pkg.scenariosFile !== undefined) roles.set(pkg.scenariosFile, "setup");
  if (pkg.charactersFile !== undefined) roles.set(pkg.charactersFile, "setup");
  if (pkg.library) {
    const { puzzleBanks, ...banks } = pkg.library;
    for (const p of Object.values(banks)) if (p !== undefined) roles.set(p, "library");
    for (const p of puzzleBanks) roles.set(p.file, "library");
  }
  for (const v of pkg.scenarios)
    for (const p of Object.values(v.config)) if (p !== undefined) roles.set(p, "setup");
  return roles;
}

/** The formats a world has no file for, neither there nor named, each at its usual path. */
function blankFiles(
  pkg: WorldPackage | undefined,
  names: ReadonlySet<string>,
  docs: ReadonlyMap<string, unknown>,
): Map<string, string> {
  const found = new Set([...docs.values()].map(formatOf));
  return new Map(
    Object.entries(SLOTS)
      // The built-in minigame levels stand in for a puzzle bank, so no empty one is offered.
      .filter(
        ([format, slot]) => format !== PUZZLE_FORMAT && !found.has(format) && !names.has(slot.path),
      )
      .filter(([format]) => !pkg || filesOfFormat(pkg, format).length === 0)
      .map(([format, slot]) => [slot.path, format]),
  );
}

/**
 * Sorts a world's files into the floor plan, Setup (the .world, cfg/setup.json, layout,
 * schedule setup, rules, finishes: how the banks get used) and the Library (the banks). Files the
 * setup names but the folder lacks are listed too, so they show as missing. `docs` holds the parsed
 * files, to read each one's `format`.
 */
export function layoutFiles(row: WorldSummary, docs: ReadonlyMap<string, unknown>): FileLayout {
  const pkgFile = packageFileIn(row.id, docs);
  const pkg = readPackage(pkgFile, docs.get(pkgFile), (n) => docs.get(n)).pkg;
  const roles = pkg ? rolesOf(pkg) : new Map<string, FileGroup>();
  const names = new Set<string>(row.files);
  for (const el of ELEMENTS) for (const f of row.elements[el.id].files) names.add(f.name);
  const groupOf = (name: string): FileGroup => {
    const role = roles.get(name);
    if (role) return role;
    const format = formatOf(docs.get(name));
    if (format === "9to5-blueprint" || name === BUILDING_FILE) return "blueprint";
    return BANK_FORMATS.has(format) ? "library" : "setup";
  };
  const floor = [...names].filter((n) => groupOf(n) === "blueprint").sort();
  const first =
    (pkg && names.has(pkg.blueprint) ? pkg.blueprint : undefined) ??
    floor.find((n) => docs.has(n)) ??
    floor[0];
  const setupFiles = [...names].filter(
    (n) => groupOf(n) === "setup" || (groupOf(n) === "blueprint" && n !== first),
  );
  const meta = metaFileOf(row.id);
  const rank = (n: string): number =>
    isPackageFile(n)
      ? 0
      : n.split("/").pop() === "scenarios.json"
        ? 1
        : n.split("/").pop() === "characters.json"
          ? 2
          : n.split("/").pop() === "setup.json"
            ? 3
            : 4;
  setupFiles.push(...([...names].some(isPackageFile) ? [] : [meta]));
  const blanks = blankFiles(pkg, names, docs);
  for (const [path, format] of blanks) {
    names.add(path);
    if (!BANK_FORMATS.has(format)) setupFiles.push(path);
  }
  return {
    blueprint: first,
    setup: [...new Set(setupFiles)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)),
    library: [...names]
      .filter((n) => BANK_FORMATS.has(blanks.get(n) ?? "") || groupOf(n) === "library")
      .sort(),
    blanks,
  };
}
