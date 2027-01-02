/** Reading a .world package and the files it names. */
import { PACKAGE_EXT, SCENARIOS_VERSION } from "./formats";
import type { WorldProblem } from "../types";
import type { thoughts } from "./characters";
import {
  type WorldCharacter,
  withName,
  fromNamed,
  upgradeCharacters,
  charactersSchema,
} from "./characters";
import {
  type WorldScenario,
  scenariosV1Schema,
  fromV1,
  scenariosV2Schema,
  scenariosSchema,
} from "./scenarios";
import type { z } from "zod";
import { type WorldPackage, type PackageResult, packageSchema } from "./schema";
import { upgradeAxisNames } from "../axis-names";

/** The package file name of a folder: `<folder>.world`. */
export function packageName(folder: string): string {
  return `${folder.slice(folder.lastIndexOf("/") + 1)}${PACKAGE_EXT}`;
}

/** True for a package file name (at the top of a folder). */
export function isPackageFile(name: string): boolean {
  return !name.includes("/") && name.endsWith(PACKAGE_EXT);
}

/** Reads a file of the world folder by its path: the parsed JSON, or undefined when missing. */
export type PathReader = (path: string) => unknown;

/** The first problems of a failed parse, one per field. */
function issuesOf(
  file: string,
  list: readonly { path: PropertyKey[]; message: string }[],
): WorldProblem[] {
  return list.slice(0, 8).map((i) => ({
    file,
    id: undefined,
    message: `${i.path.length > 0 ? `${i.path.map(String).join(".")}: ` : ""}${i.message}`,
  }));
}

/** Ids used twice in a list, as problems. */
function duplicates(file: string, what: string, list: readonly { id: string }[]) {
  const seen = new Set<string>();
  const out: WorldProblem[] = [];
  for (const { id } of list) {
    if (seen.has(id)) out.push({ file, id, message: `Duplicate ${what} id.` });
    seen.add(id);
  }
  return out;
}

/** What a scenarios document holds; `characters` only for versions 1 and 2, which held their own. */
export interface ScenariosRead {
  readonly characters: readonly WorldCharacter[] | undefined;
  readonly scenarios: readonly WorldScenario[];
  readonly problems: WorldProblem[];
}

/** Parses and checks a scenarios document; the scenarios, or the problems. */
function readScenarios(file: string, doc: unknown): ScenariosRead {
  const version = (doc as { version?: unknown } | null)?.version;
  const parsed =
    version === 1
      ? scenariosV1Schema.transform(fromV1).safeParse(doc)
      : version === 2
        ? scenariosV2Schema.safeParse(doc)
        : scenariosSchema.safeParse(doc);
  if (!parsed.success)
    return { characters: undefined, scenarios: [], problems: issuesOf(file, parsed.error.issues) };
  const { scenarios } = parsed.data;
  const characters =
    "characters" in parsed.data
      ? parsed.data.characters.map((a) => withName(fromNamed(a)))
      : undefined;
  return { characters, scenarios, problems: duplicates(file, "scenario", scenarios) };
}

/** Parses and checks a characters document. */
function readCharacters(
  file: string,
  doc: unknown,
): {
  readonly characters: readonly WorldCharacter[];
  readonly thoughts?: z.infer<typeof thoughts> | undefined;
  readonly problems: WorldProblem[];
} {
  const old = upgradeCharacters(doc);
  if (old) return { characters: old.characters.map(withName), problems: [] };
  const parsed = charactersSchema.safeParse(doc);
  if (!parsed.success) return { characters: [], problems: issuesOf(file, parsed.error.issues) };
  const { characters, thoughts: forAll } = parsed.data;
  return { characters: characters.map(withName), thoughts: forAll, problems: [] };
}

/** The scenarios and characters a package names, from whichever files hold them. */
function readCast(
  file: string,
  scenariosFile: string,
  charactersFile: string | undefined,
  read: PathReader,
) {
  const missing = (path: string, what: string): WorldProblem => ({
    file: path,
    id: undefined,
    message: `The ${what} file is missing.`,
  });
  const doc = read(scenariosFile);
  if (doc === undefined)
    return { characters: [], scenarios: [], problems: [missing(scenariosFile, "scenarios")] };
  const r = readScenarios(scenariosFile, doc);
  const problems = [...r.problems];
  let characters = r.characters ?? [];
  let forAll: WorldPackage["thoughts"];
  if (charactersFile !== undefined) {
    const list = read(charactersFile);
    if (list === undefined) problems.push(missing(charactersFile, "characters"));
    else {
      const a = readCharacters(charactersFile, list);
      characters = a.characters;
      forAll = a.thoughts;
      problems.push(...a.problems);
    }
    if (r.characters !== undefined)
      problems.push({
        file: scenariosFile,
        id: undefined,
        message: `Characters are in ${charactersFile} now: remove "characters" here and set "version" to ${String(SCENARIOS_VERSION)}.`,
      });
  } else if (r.characters === undefined && r.scenarios.length > 0) {
    problems.push({
      file,
      id: undefined,
      message:
        'This scenarios file needs a characters file: add "characters": "cfg/characters.json".',
    });
  }
  problems.push(...duplicates(charactersFile ?? scenariosFile, "character", characters));
  const ids = new Set(characters.map((a) => a.id));
  if (ids.size > 0)
    for (const v of r.scenarios)
      if (v.character !== undefined && !ids.has(v.character))
        problems.push({
          file: scenariosFile,
          id: v.id,
          message: `Unknown character "${v.character}".`,
        });
  problems.push(...requiresProblems(scenariosFile, r.scenarios));
  problems.push(...sharedProblems(scenariosFile, r.scenarios));
  problems.push(...challengePerkProblems(scenariosFile, r.scenarios));
  return { characters, thoughts: forAll, scenarios: r.scenarios, problems };
}

/** A Challenge scenario names no perks file (SCR-1630). */
function challengePerkProblems(
  file: string,
  scenarios: readonly {
    readonly id: string;
    readonly challenge?: unknown;
    readonly config: { readonly perks?: string | undefined };
  }[],
): WorldProblem[] {
  return scenarios
    .filter((v) => v.challenge !== undefined && v.config.perks !== undefined)
    .map((v) => ({ file, id: v.id, message: "A Challenge has no perks." }));
}

/** The elements a world has one of: a scenario's own parts go inside the file. */
const SHARED_ELEMENTS = ["access", "playerSchedule", "sounds"] as const;

function sharedProblems(
  file: string,
  scenarios: readonly { readonly config: WorldScenario["config"] }[],
): WorldProblem[] {
  return SHARED_ELEMENTS.flatMap((key) => {
    const [first, ...others] = new Set(scenarios.flatMap((v) => v.config[key] ?? []));
    return others.map((other) => ({
      file,
      id: undefined,
      message: `A world has one ${key} file: every scenario names "${first ?? ""}", not "${other}". Put what differs under "scenarios" in that file.`,
    }));
  });
}

/** A scenario may require only one listed before it, so the first is never locked (SCR-1511). */
function requiresProblems(
  file: string,
  scenarios: readonly { readonly id: string; readonly requires?: string | undefined }[],
): WorldProblem[] {
  return scenarios.flatMap((v, i) => {
    if (v.requires === undefined || scenarios.slice(0, i).some((x) => x.id === v.requires))
      return [];
    const message = `"requires" must name a scenario listed before this one, not "${v.requires}".`;
    return [{ file, id: v.id, message }];
  });
}

/**
 * Parses and checks a `.world` document: the schema, then the scenarios and characters files it names
 * (read with `read`), and that a package with scenarios has a library (and the reverse).
 */
export function readPackage(file: string, doc: unknown, read: PathReader): PackageResult {
  const parsed = packageSchema.safeParse(doc);
  if (!parsed.success) {
    return { pkg: undefined, problems: issuesOf(file, parsed.error.issues) };
  }
  const { scenarios: scenariosFile, characters: charactersFile, ...rest } = parsed.data;
  const cast =
    scenariosFile === undefined
      ? { characters: [], scenarios: [], problems: [] }
      : readCast(file, scenariosFile, charactersFile, (p) => upgradeAxisNames(read(p)));
  const problems: WorldProblem[] = [...cast.problems];
  if (scenariosFile !== undefined && !rest.library) {
    problems.push({ file, id: undefined, message: "Scenarios need a library of banks." });
  }
  if (rest.library && scenariosFile === undefined) {
    problems.push({ file, id: undefined, message: "A library needs a scenarios file." });
  }
  const { characters, scenarios, thoughts: forAll } = cast;
  const pkg: WorldPackage = {
    ...rest,
    scenariosFile,
    charactersFile,
    characters,
    scenarios,
    thoughts: forAll,
  };
  return { pkg: problems.length === 0 ? pkg : undefined, problems };
}
