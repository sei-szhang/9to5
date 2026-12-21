import floorSchemaText from "../../../docs/blueprint-spec/9to5-blueprint.v1.schema.json?raw";
import floorExampleText from "../../../docs/blueprint-spec/schema-example.json?raw";
import authoringGuide from "../../../docs/workweek/authoring-guide.md?raw";
import scenarioFolders from "../../../docs/scenario-folders.md?raw";
import { AUTHORING_PROMPT } from "../../plan";
import { bundledSchemas } from "../../workweek";
import { bundledFolder } from "./bundled";
import { FORMATS, infoOf, peekFormat, type FormatInfo } from "./formats";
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
  if (format === "9to5-blueprint") return ["schema/9to5-blueprint.v1.schema.json", floorSchemaText];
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

/** The simple instructions for one non-floor file. */
function simpleInstructions(
  info: FormatInfo,
  file: string,
  version: number,
  deps: string[],
): string {
  const lines = [
    `You are writing a 9to5 "${info.label}" file (${file}): ${info.about}.`,
    "",
    "The attached zip holds:",
    `- schema/: the JSON Schema of ${info.format} version ${String(version)}. The output must validate against it.`,
    "- example/: a working example of the same kind of file.",
    "- current/: the file as it is now. Revise it and keep what works; if it is empty, start from the example.",
  ];
  if (deps.length > 0) {
    lines.push(
      `- current/ also holds the files this one refers to (${deps.join(", ")}). Every id you refer to must exist there.`,
    );
  }
  lines.push(
    "",
    `Return only the complete JSON of the file, with "format": "${info.format}" and "version": ${String(version)}. Do not add fields the schema does not list. Keep ids lower-case words with dashes.`,
  );
  return lines.join("\n");
}

/** Instructions and files for one file of the scenario (a library bank, a config or the blueprint). */
function filePack(
  name: string,
  hint: string | undefined,
  files: ReadonlyMap<string, string>,
): AiPack | undefined {
  const text = files.get(name);
  const format = peekFormat(text).format ?? hint;
  const info = format === undefined ? undefined : infoOf(format);
  if (!info) return undefined;
  const entries = new Map<string, ZipEntry>();
  addFormat(entries, info.format);
  if (text !== undefined) entries.set(`current/${name}`, entry(`current/${name}`, text));
  const byFormat = filesByFormat(files);
  const deps: string[] = [];
  for (const dep of info.depends) {
    const found = byFormat.get(dep) ?? [];
    if (found.length === 0) continue;
    addFormat(entries, dep);
    for (const file of found) {
      if (file === name) continue;
      entries.set(`current/${file}`, entry(`current/${file}`, files.get(file) ?? ""));
      deps.push(file);
    }
  }
  const version = currentVersion(info.format) ?? 1;
  const instructions =
    info.format === "9to5-blueprint"
      ? AUTHORING_PROMPT
      : simpleInstructions(info, name, version, deps);
  entries.set("INSTRUCTIONS.md", entry("INSTRUCTIONS.md", instructions));
  return {
    zipName: `9to5-create-from-ai-${info.label.toLowerCase().replaceAll(" ", "-")}.zip`,
    entries: [...entries.values()],
    instructions,
  };
}

/** Everything an AI needs to write a whole scenario: all schemas, examples, guides, current files. */
function wholePack(files: ReadonlyMap<string, string>): AiPack {
  const entries = new Map<string, ZipEntry>();
  for (const f of FORMATS) addFormat(entries, f.format);
  for (const [name, text] of files) entries.set(`current/${name}`, entry(`current/${name}`, text));
  entries.set("docs/scenario-folders.md", entry("docs/scenario-folders.md", scenarioFolders));
  entries.set("docs/authoring-guide.md", entry("docs/authoring-guide.md", authoringGuide));
  const lines = [
    "You are writing a complete 9to5 scenario: a folder with one <name>.scnr package, a blueprint, banks in lib/ and configs in cfg/.",
    "",
    "The attached zip holds:",
    "- schema/ and example/: for every JSON format, the JSON Schema and a working example (including the .scnr: scenario.v3.schema.json; docs/scenario-folders.md explains it).",
    "- current/: the scenario's files as they are now. Revise them and keep what works; if it is empty, start from the examples.",
    "- docs/: scenario-folders.md (layout and the .scnr) and authoring-guide.md.",
    "",
    "Write the files in this order, because each refers to ids in the ones before it:",
    ...FORMATS.map((f, i) => `${String(i + 1)}. ${f.label} (${f.format}): ${f.about}.`),
    "",
    'Return every file with its path in the folder. Each file must validate against its schema and carry its own "format" and "version". List every file in the .scnr by its relative path.',
    "",
    "For the blueprint, follow these instructions:",
    "",
    AUTHORING_PROMPT,
  ];
  const instructions = lines.join("\n");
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
