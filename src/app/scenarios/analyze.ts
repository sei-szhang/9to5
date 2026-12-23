import {
  AVATARS_FORMAT,
  isPackageFile,
  packageName,
  readPackage,
  type ScenarioPackage,
  variantLabel,
} from "../../workweek";
import { checkJson } from "../plans/JsonEditor";
import { FORMATS } from "./formats";
import { SLOTS } from "./slots";
import { metaFileOf, readMeta, type ScenarioMeta } from "./meta";

/** The parts a scenario can have (human feedback 13/14, SCR-036). */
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

/**
 * Where a scenario comes from: `preset` (shipped in `content/test/` or `content/premade/`,
 * read-only) or `user` (yours).
 */
export type ScenarioSource = "preset" | "user";

/** Where one of your scenarios is kept: a file in `content/user/`, or this browser. */
export type ScenarioLocation = "disk" | "browser";

/** How big a scenario is: lines of its JSON files, and bytes of every file in it. */
export interface ScenarioSize {
  readonly lines: number;
  readonly bytes: number;
}

/** Column order of the scenario table: label and the file formats that make up each element. */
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
    formats: ["9to5-dialogue-bank", "9to5-social-question-bank"],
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
export const BUILDING_FILE = "building.json";

/** One file of an element: present in the folder or only named by the setup. */
export interface ElementFile {
  readonly name: string;
  readonly present: boolean;
}

/** Whether a scenario has an element, and the files that make it up. */
export interface ElementState {
  readonly id: ElementId;
  readonly present: boolean;
  readonly files: readonly ElementFile[];
}

/** The two file groups the Play lobby counts, as the Scenario Editor's tabs name them. */
export type CountGroup = "manifest" | "library";

/** How many of a group's possible files a scenario has, and the names of those it lacks. */
export interface GroupCount {
  readonly have: number;
  readonly total: number;
  readonly missing: readonly string[];
}

/** A scenario row: what it is, what it has, and what is missing. */
export interface ScenarioSummary {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly source: ScenarioSource;
  /** Where your own scenario is kept; absent for a built-in one. */
  readonly location?: ScenarioLocation;
  readonly size?: ScenarioSize;
  /** Shipped in `content/premade/` (SCR-600); any other built-in scenario is a test. */
  readonly premade: boolean;
  readonly floors: number | undefined;
  /** The blueprint's building name, when it gives one. */
  readonly building?: string;
  /** The `.scnr` has variants (setups); without them only the blueprint can be played. */
  readonly hasSetup: boolean;
  /** The variants of the `.scnr` (id and job title), in file order. */
  readonly variants: readonly { readonly id: string; readonly name: string }[];
  /** Ids of the things to find in any variant (SCR-1071). */
  readonly collectibles: readonly string[];
  /** The avatars of the `.scnr` (id and name), in file order. */
  readonly avatars: readonly { readonly id: string; readonly name: string }[];
  readonly elements: Readonly<Record<ElementId, ElementState>>;
  readonly counts: Readonly<Record<CountGroup, GroupCount>>;
  /** Every JSON file of the scenario, by name. */
  readonly files: readonly string[];
  /** The metadata fields of the `.scnr` (empty when the file is missing). */
  readonly meta: Partial<ScenarioMeta>;
  /** Problems found in the `.scnr`, for the viewer. */
  readonly metaProblems: readonly string[];
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The `format` of a parsed document, or "" when it has none. */
export function formatOf(doc: unknown): string {
  return isObject(doc) && typeof doc.format === "string" ? doc.format : "";
}

/** "full-scenario-test" becomes "Full Scenario Test". */
export function prettyName(id: string): string {
  const last = id.slice(id.lastIndexOf("/") + 1);
  return last
    .split(/[-_]+/)
    .filter((w) => w !== "")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

type LibKey =
  | "furnishingBank"
  | "decorationBank"
  | "imageBank"
  | "audioBank"
  | "peopleBank"
  | "dialogueBank"
  | "socialQuestionBank"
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

/** Which Library and Manifest entries of a `.scnr` make up each element. */
const ELEMENT_FILES: Readonly<
  Record<Exclude<ElementId, "blueprint">, readonly [readonly LibKey[], readonly CfgKey[]]>
> = {
  furnishings: [["furnishingBank"], ["furnishingLayout"]],
  finishes: [
    ["decorationBank", "imageBank"],
    ["finishes", "pictures"],
  ],
  people: [["peopleBank"], []],
  dialogue: [["dialogueBank", "socialQuestionBank"], []],
  tasks: [["taskBank"], []],
  schedule: [["scheduleBank"], ["playerSchedule"]],
  rules: [[], ["rules", "access", "endings", "collectibles", "perks"]],
  quizzes: [["triviaBank", "puzzleBanks"], []],
  audio: [["audioBank"], ["sounds"]],
};

/** The files a package names for an element (every variant's Manifest elements together). */
function namedFiles(pkg: ScenarioPackage, id: ElementId): readonly string[] {
  if (id === "blueprint") return [pkg.blueprint];
  const [libKeys, cfgKeys] = ELEMENT_FILES[id];
  const out: string[] = [];
  for (const k of libKeys) {
    const v = pkg.library?.[k];
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) out.push(...v.map((p) => p.file));
  }
  for (const v of pkg.variants) {
    for (const k of cfgKeys) {
      const path = v.config[k];
      if (path !== undefined) out.push(path);
    }
  }
  return [...new Set(out)];
}

/** The package entry that names each format's file (the variants file has its own field). */
const LIB_KEY: Readonly<Record<string, LibKey>> = {
  "9to5-furnishing-bank": "furnishingBank",
  "9to5-decoration-bank": "decorationBank",
  "9to5-image-bank": "imageBank",
  "9to5-audio-bank": "audioBank",
  "9to5-people-bank": "peopleBank",
  "9to5-dialogue-bank": "dialogueBank",
  "9to5-social-question-bank": "socialQuestionBank",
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
function filesOfFormat(pkg: ScenarioPackage, format: string): readonly string[] {
  const lib = LIB_KEY[format];
  if (lib !== undefined) {
    const v = pkg.library?.[lib];
    if (typeof v === "string") return [v];
    return Array.isArray(v) ? v.map((p) => p.file) : [];
  }
  const cfg = CFG_KEY[format];
  if (format === AVATARS_FORMAT) return pkg.avatarsFile === undefined ? [] : [pkg.avatarsFile];
  if (cfg === undefined) return pkg.variantsFile === undefined ? [] : [pkg.variantsFile];
  return pkg.variants.flatMap((v) => v.config[cfg] ?? []);
}

/**
 * Counts a group's files: one possible file per format of the group. With a package the file must
 * be named and there; without one, any file of the format counts.
 */
function countGroup(
  group: CountGroup,
  pkg: ScenarioPackage | undefined,
  files: ReadonlyMap<string, unknown>,
): GroupCount {
  const formats = FORMATS.filter((f) => f.group === group);
  const found = new Set([...files.values()].map(formatOf));
  const has = (format: string): boolean => {
    if (!pkg) return found.has(format);
    // A version 2 variants file holds the avatars itself.
    if (format === AVATARS_FORMAT && pkg.avatarsFile === undefined) return pkg.avatars.length > 0;
    const named = filesOfFormat(pkg, format);
    return named.length > 0 && named.every((n) => files.has(n));
  };
  const missing = formats.filter((f) => !has(f.format)).map((f) => f.label);
  return { have: formats.length - missing.length, total: formats.length, missing };
}

/** The `.scnr` file name of a folder's files: `<folder>.scnr`, else the only one at the top. */
export function packageFileIn(id: string, files: ReadonlyMap<string, unknown>): string {
  const own = packageName(id);
  return files.has(own) ? own : ([...files.keys()].find(isPackageFile) ?? own);
}

function elementState(
  el: (typeof ELEMENTS)[number],
  pkg: ScenarioPackage | undefined,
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
): { pkg: ScenarioPackage | undefined; meta: Partial<ScenarioMeta>; problems: string[] } {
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

/** The ids of everything to find, read leniently: a broken file counts for nothing. */
function collectibleIds(
  pkg: ScenarioPackage | undefined,
  files: ReadonlyMap<string, unknown>,
): string[] {
  const paths = pkg?.variants.flatMap((v) => v.config.collectibles ?? []) ?? [];
  const ids = paths.flatMap((path) => {
    const doc = files.get(path) as { sets?: { items?: { id?: unknown }[] }[] } | undefined;
    const sets = Array.isArray(doc?.sets) ? doc.sets : [];
    return sets.flatMap((s) => (Array.isArray(s.items) ? s.items.map((i) => i.id) : []));
  });
  return [...new Set(ids.filter((id) => typeof id === "string"))];
}

/**
 * Works out which elements a scenario folder has. With a valid `.scnr` the package names each
 * element's files, so a named file that is not there counts as missing; without one, an element
 * is present when a file of its format is. `files` maps paths in the folder to parsed JSON.
 */
export function summarizeScenario(args: {
  readonly id: string;
  readonly name?: string;
  readonly description?: string;
  readonly source: ScenarioSource;
  /** Shipped in `content/premade/`. */
  readonly premade?: boolean | undefined;
  readonly files: ReadonlyMap<string, unknown>;
  /** Files that are not valid JSON, by path (SCR-131): listed, and named in the problems. */
  readonly raw?: ReadonlyMap<string, string>;
}): ScenarioSummary {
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
    premade: args.premade ?? false,
    floors,
    ...building,
    hasSetup: (pkg?.variants.length ?? 0) > 0,
    variants: pkg?.variants.map((v) => ({ id: v.id, name: variantLabel(v) })) ?? [],
    avatars: pkg?.avatars.map((a) => ({ id: a.id, name: a.name })) ?? [],
    collectibles: collectibleIds(pkg, files),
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

/** True when the whole scenario (every element) is present. */
export function isComplete(s: ScenarioSummary): boolean {
  return ELEMENTS.every((e) => s.elements[e.id].present);
}

/** Number of elements present, for sorting the table. */
export function presentCount(s: ScenarioSummary): number {
  return ELEMENTS.filter((e) => s.elements[e.id].present).length;
}

/** Where a file sits in the Scenario Editor: the floor plan, Setup or the Library of banks. */
export type FileGroup = "blueprint" | "setup" | "library";

/** The file formats that are banks: the repository of things the setup draws on. */
const BANK_FORMATS: ReadonlySet<string> = new Set([
  "9to5-image-bank",
  "9to5-audio-bank",
  "9to5-furnishing-bank",
  "9to5-decoration-bank",
  "9to5-people-bank",
  "9to5-dialogue-bank",
  "9to5-social-question-bank",
  "9to5-task-bank",
  "9to5-schedule-bank",
  "9to5-trivia-bank",
  "9to5-puzzle-bank",
]);

/** The viewer's three file lists for a scenario (SCR-045). */
export interface FileLayout {
  readonly blueprint: string | undefined;
  /** The `.scnr`, `cfg/setup.json`, then the files that say how the banks are used. */
  readonly setup: readonly string[];
  /** One bank per file. */
  readonly library: readonly string[];
  /** Files the scenario lacks that still get an empty tab: path to format (SCR-471). */
  readonly blanks: ReadonlyMap<string, string>;
}

/** The group of each file a package names: blueprint, library banks, Manifest elements. */
function rolesOf(pkg: ScenarioPackage): Map<string, FileGroup> {
  const roles = new Map<string, FileGroup>([[pkg.blueprint, "blueprint"]]);
  if (pkg.variantsFile !== undefined) roles.set(pkg.variantsFile, "setup");
  if (pkg.avatarsFile !== undefined) roles.set(pkg.avatarsFile, "setup");
  if (pkg.library) {
    const { puzzleBanks, ...banks } = pkg.library;
    for (const p of Object.values(banks)) if (p !== undefined) roles.set(p, "library");
    for (const p of puzzleBanks) roles.set(p.file, "library");
  }
  for (const v of pkg.variants)
    for (const p of Object.values(v.config)) if (p !== undefined) roles.set(p, "setup");
  return roles;
}

/** The formats a scenario has no file for, neither there nor named, each at its usual path. */
function blankFiles(
  pkg: ScenarioPackage | undefined,
  names: ReadonlySet<string>,
  docs: ReadonlyMap<string, unknown>,
): Map<string, string> {
  const found = new Set([...docs.values()].map(formatOf));
  return new Map(
    Object.entries(SLOTS)
      .filter(([format, slot]) => !found.has(format) && !names.has(slot.path))
      .filter(([format]) => !pkg || filesOfFormat(pkg, format).length === 0)
      .map(([format, slot]) => [slot.path, format]),
  );
}

/**
 * Sorts a scenario's files into the floor plan, Setup (the .scnr, cfg/setup.json, layout,
 * schedule setup, rules, finishes: how the banks get used) and the Library (the banks). Files the
 * setup names but the folder lacks are listed too, so they show as missing. `docs` holds the parsed
 * files, to read each one's `format`.
 */
export function layoutFiles(row: ScenarioSummary, docs: ReadonlyMap<string, unknown>): FileLayout {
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
      : n.split("/").pop() === "variants.json"
        ? 1
        : n.split("/").pop() === "avatars.json"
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
