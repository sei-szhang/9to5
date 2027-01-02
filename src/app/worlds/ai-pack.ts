import { upgradeAxisNames } from "../../workweek";
import { parseJson } from "./bundled";
import floorExampleText from "../../../docs/blueprint-spec/schema-example.json?raw";
import bestPractices from "../../../docs/world-designs/best-practices.md?raw";
import challengeBrief from "../../../docs/world-designs/challenge-brief.md?raw";
import { fileInstructions, worldInstructions } from "./ai-prompts";
import { PACKAGE_FORMAT } from "../../workweek";
import { bundledFolder } from "./bundled";
import { FORMATS, infoOf, peekFormat, PUZZLE_BANK, USES } from "./formats";
import { schemaDoc } from "./schema-docs";
import type { ZipEntry } from "./zip";

/** What a Create from AI tab hands over: the zip's files, the copyable instructions, a zip name. */
export interface AiPack {
  readonly zipName: string;
  readonly entries: readonly ZipEntry[];
  readonly instructions: string;
}

/** Which Create from AI tab: one JSON file of the world, or the whole world. */
export type AiScope =
  | {
      readonly kind: "file";
      readonly name: string;
      /** The format to use when the file is missing or empty (a world with no blueprint yet). */
      readonly format?: string;
    }
  | { readonly kind: "all" };

const enc = new TextEncoder();
const entry = (path: string, text: string): ZipEntry => ({ path, data: enc.encode(text) });
/** The shipped world whose files are the examples. */
export const EXAMPLE_WORLD = "preset/full-world-test";

/** The schema file of a format at its current version: `[zip path, text]`, or undefined. */
function schemaOf(format: string): [string, string] | undefined {
  const doc = schemaDoc(format);
  return doc ? [`schema/${doc.name}`, doc.text] : undefined;
}

/** A worked example of a format: the blueprint example, or the same file in the Full World Test. */
function exampleOf(format: string): [string, string] | undefined {
  const name = format.replace(/^9to5-/, "");
  if (format === "9to5-blueprint") return [`example/${name}.example.json`, floorExampleText];
  const folder = bundledFolder(EXAMPLE_WORLD);
  for (const doc of folder?.files.values() ?? []) {
    if (peekFormat(JSON.stringify(doc)).format === format) {
      return [`example/${name}.example.json`, JSON.stringify(doc, null, 2)];
    }
  }
  return undefined;
}

/** Every file (by name) of each format in the world's current texts: two layouts are two files. */
function filesByFormat(files: ReadonlyMap<string, string>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const name of [...files.keys()].sort()) {
    const { format } = peekFormat(files.get(name));
    if (format !== undefined) out.set(format, [...(out.get(format) ?? []), name]);
  }
  return out;
}

/** A file's text as given to the AI: old capital names are replaced (SCR-870). */
function currentText(text: string): string {
  const doc = parseJson(text);
  const next = upgradeAxisNames(doc);
  return next === doc ? text : JSON.stringify(next, null, 2);
}

/** Formats no AI is asked to write: the minigame levels are built into the game (SCR-760). */
const NOT_WRITTEN: readonly string[] = [PUZZLE_BANK];

function addFormat(entries: Map<string, ZipEntry>, format: string): void {
  for (const found of [schemaOf(format), exampleOf(format)]) {
    if (found) entries.set(found[0], entry(found[0], found[1]));
  }
}

/** Instructions and files for one file of the world (a Library or Manifest element, or the blueprint). */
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
  if (text !== undefined)
    entries.set(`current/${name}`, entry(`current/${name}`, currentText(text)));
  const byFormat = filesByFormat(files);
  // The package lists every file, so it needs them all.
  const needed =
    info.format === PACKAGE_FORMAT
      ? [...files.keys()]
      : [...new Set([...info.depends, ...(USES[info.format] ?? [])])].flatMap((dep) => {
          const found = byFormat.get(dep) ?? [];
          if (found.length > 0 && !NOT_WRITTEN.includes(dep)) addFormat(entries, dep);
          return found;
        });
  for (const file of needed) {
    if (file === name) continue;
    entries.set(`current/${file}`, entry(`current/${file}`, currentText(files.get(file) ?? "")));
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
    if (order.includes(format) || NOT_WRITTEN.includes(format)) return;
    for (const dep of infoOf(format)?.depends ?? []) add(dep);
    order.push(format);
  };
  for (const f of FORMATS) if (f.format !== PACKAGE_FORMAT) add(f.format);
  return [...order, PACKAGE_FORMAT];
}

/**
 * Everything an AI needs to write a whole world: all schemas, examples and current files, and the
 * best practices for designing one.
 */
function wholePack(files: ReadonlyMap<string, string>): AiPack {
  const entries = new Map<string, ZipEntry>();
  for (const f of FORMATS) if (!NOT_WRITTEN.includes(f.format)) addFormat(entries, f.format);
  for (const [name, text] of files)
    entries.set(`current/${name}`, entry(`current/${name}`, currentText(text)));
  const instructions = worldInstructions(writingOrder());
  entries.set("INSTRUCTIONS.md", entry("INSTRUCTIONS.md", instructions));
  entries.set("BEST-PRACTICES.md", entry("BEST-PRACTICES.md", bestPractices));
  entries.set("CHALLENGE.md", entry("CHALLENGE.md", challengeBrief));
  return {
    zipName: "9to5-create-from-ai-world.zip",
    entries: [...entries.values()],
    instructions,
  };
}

/**
 * The Create from AI pack of a tab (SCR-054). It holds the schema, the example and the current
 * JSON, plus the files this one depends on (blueprint or banks). `files` is the world's
 * current texts by path. Undefined when the file's format is unknown.
 */
export function buildAiPack(
  scope: AiScope,
  files: ReadonlyMap<string, string>,
): AiPack | undefined {
  return scope.kind === "all" ? wholePack(files) : filePack(scope.name, scope.format, files);
}
