import floorSchemaText from "../../../docs/blueprint-spec/9to5-blueprint.v2.schema.json?raw";
import floorExampleText from "../../../docs/blueprint-spec/schema-example.json?raw";
import { fileInstructions, scenarioInstructions } from "./ai-prompts";
import { bundledSchemas, PACKAGE_FORMAT } from "../../workweek";
import { bundledFolder } from "./bundled";
import { FORMATS, infoOf, peekFormat, USES } from "./formats";
import { currentVersion } from "./versions";
import type { ZipEntry } from "./zip";

/** What a Create from AI tab hands over: the zip's files, the copyable instructions, a zip name. */
export interface AiPack {
  readonly zipName: string;
  readonly entries: readonly ZipEntry[];
  readonly instructions: string;
}

/** Which Create from AI tab: one JSON file of the scenario, or the whole scenario. */
export type AiScope =
  | {
      readonly kind: "file";
      readonly name: string;
      /** The format to use when the file is missing or empty (a scenario with no blueprint yet). */
      readonly format?: string;
    }
  | { readonly kind: "all" };

const enc = new TextEncoder();
const entry = (path: string, text: string): ZipEntry => ({ path, data: enc.encode(text) });
const PRESET = "preset/full-scenario-test";

/** The schema file of a format at its current version: `[zip path, text]`, or undefined. */
function schemaOf(format: string): [string, string] | undefined {
  if (format === "9to5-blueprint") return ["schema/9to5-blueprint.v2.schema.json", floorSchemaText];
  const version = currentVersion(format);
  const found = bundledSchemas().find((s) => s.format === format && s.version === version);
  if (!found) return undefined;
  return [
    `schema/${format.replace(/^9to5-/, "")}.v${String(found.version)}.schema.json`,
    JSON.stringify(found.doc, null, 2),
  ];
}

/** A worked example of a format: the blueprint example, or the same file in the Full Scenario Test. */
function exampleOf(format: string): [string, string] | undefined {
  const name = format.replace(/^9to5-/, "");
  if (format === "9to5-blueprint") return [`example/${name}.example.json`, floorExampleText];
  const folder = bundledFolder(PRESET);
  for (const doc of folder?.files.values() ?? []) {
    if (peekFormat(JSON.stringify(doc)).format === format) {
      return [`example/${name}.example.json`, JSON.stringify(doc, null, 2)];
    }
  }
  return undefined;
}

/** Every file (by name) of each format in the scenario's current texts: two layouts are two files. */
function filesByFormat(files: ReadonlyMap<string, string>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const name of [...files.keys()].sort()) {
    const { format } = peekFormat(files.get(name));
    if (format !== undefined) out.set(format, [...(out.get(format) ?? []), name]);
  }
  return out;
}

function addFormat(entries: Map<string, ZipEntry>, format: string): void {
  for (const found of [schemaOf(format), exampleOf(format)]) {
    if (found) entries.set(found[0], entry(found[0], found[1]));
  }
}

/** Instructions and files for one file of the scenario (a library bank, a config or the blueprint). */
function filePack(
  name: string,
  hint: string | undefined,
  files: ReadonlyMap<string, string>,
): AiPack | undefined {
  const text = files.get(name);
  // An old or mistyped "format" falls back to what the tab is for, so the file can be updated.
  const own = peekFormat(text).format;
  const info = infoOf(own ?? "") ?? infoOf(hint ?? "");
  if (!info) return undefined;
  const entries = new Map<string, ZipEntry>();
  addFormat(entries, info.format);
  if (text !== undefined) entries.set(`current/${name}`, entry(`current/${name}`, text));
  const byFormat = filesByFormat(files);
  // The package lists every file, so it needs them all.
  const needed =
    info.format === PACKAGE_FORMAT
      ? [...files.keys()]
      : [...new Set([...info.depends, ...(USES[info.format] ?? [])])].flatMap((dep) => {
          const found = byFormat.get(dep) ?? [];
          if (found.length > 0) addFormat(entries, dep);
          return found;
        });
  for (const file of needed) {
    if (file === name) continue;
    entries.set(`current/${file}`, entry(`current/${file}`, files.get(file) ?? ""));
  }
  const instructions = fileInstructions(info);
  entries.set("INSTRUCTIONS.md", entry("INSTRUCTIONS.md", instructions));
  return {
    zipName: `9to5-create-from-ai-${info.label.toLowerCase().replaceAll(" ", "-")}.zip`,
    entries: [...entries.values()],
    instructions,
  };
}

/** Formats ordered so that each comes after the ones it depends on; the package comes last. */
export function writingOrder(): string[] {
  const order: string[] = [];
  const add = (format: string): void => {
    if (order.includes(format)) return;
    for (const dep of infoOf(format)?.depends ?? []) add(dep);
    order.push(format);
  };
  for (const f of FORMATS) if (f.format !== PACKAGE_FORMAT) add(f.format);
  return [...order, PACKAGE_FORMAT];
}

/** Everything an AI needs to write a whole scenario: all schemas, examples and current files. */
function wholePack(files: ReadonlyMap<string, string>): AiPack {
  const entries = new Map<string, ZipEntry>();
  for (const f of FORMATS) addFormat(entries, f.format);
  for (const [name, text] of files) entries.set(`current/${name}`, entry(`current/${name}`, text));
  const instructions = scenarioInstructions(writingOrder());
  entries.set("INSTRUCTIONS.md", entry("INSTRUCTIONS.md", instructions));
  return {
    zipName: "9to5-create-from-ai-scenario.zip",
    entries: [...entries.values()],
    instructions,
  };
}

/**
 * The Create from AI pack of a tab (SCR-054). It holds the schema, the example and the current
 * JSON, plus the files this one depends on (blueprint or banks). `files` is the scenario's
 * current texts by path. Undefined when the file's format is unknown.
 */
export function buildAiPack(
  scope: AiScope,
  files: ReadonlyMap<string, string>,
): AiPack | undefined {
  return scope.kind === "all" ? wholePack(files) : filePack(scope.name, scope.format, files);
}
