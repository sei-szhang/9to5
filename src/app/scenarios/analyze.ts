import { META_FILE, readMeta, type ScenarioMeta } from "./meta";

/** The parts a scenario can have (human feedback 13/14, SCR-036). */
export type ElementId =
  | "floorplan"
  | "furnishings"
  | "finishes"
  | "people"
  | "dialogue"
  | "tasks"
  | "schedule"
  | "rules"
  | "quizzes";

/**
 * Where a scenario comes from: `preset` (shipped in `content/preset/`, read-only), `user`
 * (`content/user/`) or `saved` (a floorplan spec saved in this browser).
 */
export type ScenarioSource = "preset" | "user" | "saved";

/** Column order of the scenario table: label and the file formats that make up each element. */
export const ELEMENTS: readonly {
  readonly id: ElementId;
  readonly label: string;
  readonly formats: readonly string[];
}[] = [
  { id: "floorplan", label: "Floor plan", formats: ["9to5-floorplan"] },
  {
    id: "furnishings",
    label: "Furnishings",
    formats: ["9to5-furnishing-bank", "9to5-furnishing-layout"],
  },
  {
    id: "finishes",
    label: "Finishes",
    formats: ["9to5-building-finishes", "9to5-decoration-bank"],
  },
  { id: "people", label: "People", formats: ["9to5-people-bank"] },
  { id: "dialogue", label: "Dialogue", formats: ["9to5-dialogue-bank"] },
  { id: "tasks", label: "Tasks", formats: ["9to5-task-bank"] },
  {
    id: "schedule",
    label: "Schedule",
    formats: ["9to5-schedule-bank", "9to5-player-schedule-setup"],
  },
  { id: "rules", label: "Rules", formats: ["9to5-gameplay-rules"] },
  { id: "quizzes", label: "Quizzes & puzzles", formats: ["9to5-trivia-bank", "9to5-puzzle-bank"] },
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

/** A scenario row: what it is, what it has, and what is missing. */
export interface ScenarioSummary {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly source: ScenarioSource;
  readonly floors: number | undefined;
  /** A `setup.json` ties the files together; without it only a floor plan can be played. */
  readonly hasSetup: boolean;
  readonly elements: Readonly<Record<ElementId, ElementState>>;
  /** Every JSON file of the scenario, by name. */
  readonly files: readonly string[];
  /** The fields of `scenario.json` (empty when the file is missing). */
  readonly meta: Partial<ScenarioMeta>;
  /** Problems found in `scenario.json`, for the viewer. */
  readonly metaProblems: readonly string[];
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The `format` of a parsed document, or "" when it has none. */
export function formatOf(doc: unknown): string {
  return isObject(doc) && typeof doc.format === "string" ? doc.format : "";
}

/** "work-week-demo" becomes "Work Week Demo". */
export function prettyName(id: string): string {
  const last = id.slice(id.lastIndexOf("/") + 1);
  return last
    .split(/[-_]+/)
    .filter((w) => w !== "")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** The files the setup names for an element, or undefined when it names none. */
function namedFiles(setup: Json, id: ElementId): readonly string[] {
  const f = isObject(setup.files) ? setup.files : {};
  const pick = (...keys: string[]): string[] =>
    keys.flatMap((k) => (typeof f[k] === "string" ? [f[k]] : []));
  const puzzles = Array.isArray(setup.puzzleBanks)
    ? setup.puzzleBanks.flatMap((p: unknown) =>
        isObject(p) && typeof p.file === "string" ? [p.file] : [],
      )
    : [];
  switch (id) {
    case "floorplan":
      return pick("floorplan");
    case "furnishings":
      return pick("furnishingBank", "furnishingLayout");
    case "people":
      return pick("peopleBank");
    case "dialogue":
      return pick("dialogueBank");
    case "tasks":
      return pick("taskBank");
    case "schedule":
      return pick("scheduleBank", "playerSchedule");
    case "rules":
      return pick("rules");
    case "quizzes":
      return [...pick("triviaBank"), ...puzzles];
    case "finishes":
      return [];
  }
}

function elementState(
  el: (typeof ELEMENTS)[number],
  setup: Json | undefined,
  files: ReadonlyMap<string, unknown>,
): ElementState {
  const named = setup && el.id !== "finishes" ? namedFiles(setup, el.id) : undefined;
  const isFloorplanFile = (name: string, d: unknown): boolean =>
    el.id === "floorplan" && name === BUILDING_FILE && isObject(d);
  const list: ElementFile[] =
    named !== undefined
      ? named.map((name) => ({ name, present: files.has(name) }))
      : [...files]
          .filter(([name, d]) => el.formats.includes(formatOf(d)) || isFloorplanFile(name, d))
          .map(([name]) => ({ name, present: true }));
  return { id: el.id, present: list.length > 0 && list.every((f) => f.present), files: list };
}

/** Floor count and building name of the first present floor plan file. */
function planInfo(
  floorplan: ElementState,
  files: ReadonlyMap<string, unknown>,
): { floors: number | undefined; title: string | undefined } {
  const name = floorplan.files.find((f) => f.present)?.name;
  const plan = name === undefined ? undefined : files.get(name);
  if (!isObject(plan)) return { floors: undefined, title: undefined };
  const building = isObject(plan.building) ? plan.building : undefined;
  return {
    floors: Array.isArray(plan.floors) ? plan.floors.length : undefined,
    title: typeof building?.name === "string" ? building.name : undefined,
  };
}

/**
 * Works out which elements a scenario folder has. With a `setup.json` (format `9to5-setup`) the
 * setup names each element's files, so a named file that is not there counts as missing; without
 * one, an element is present when a file of its format is. `files` maps file names to parsed JSON.
 */
export function summarizeScenario(args: {
  readonly id: string;
  readonly name?: string;
  readonly description?: string;
  readonly source: ScenarioSource;
  readonly files: ReadonlyMap<string, unknown>;
}): ScenarioSummary {
  const { files } = args;
  const setupDoc = files.get("setup.json");
  const setup = formatOf(setupDoc) === "9to5-setup" && isObject(setupDoc) ? setupDoc : undefined;
  const elements = {} as Record<ElementId, ElementState>;
  for (const el of ELEMENTS) elements[el.id] = elementState(el, setup, files);
  const { floors, title } = planInfo(elements.floorplan, files);
  const { meta, problems } = readMeta(files.get(META_FILE));
  return {
    id: args.id,
    name: args.name ?? meta.name ?? prettyName(args.id),
    description: args.description ?? meta.description ?? title ?? "",
    source: args.source,
    floors,
    hasSetup: setup !== undefined,
    elements,
    files: [...files.keys()].sort(),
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

/** Only buildings saved in the browser can be edited or deleted; presets, demos and files cannot. */
export function isEditable(s: ScenarioSummary): boolean {
  return s.source === "saved";
}
