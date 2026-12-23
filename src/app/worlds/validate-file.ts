import { upgradeAxisNames } from "../../workweek";
import { checkJson } from "../plans/JsonEditor";
import { checkSchema, type SchemaIssue } from "./schema-check";
import { schemaDocsFor, type SchemaDoc } from "./schema-docs";
import { checkVersions } from "./versions";

/** What Validate JSON says about one file. */
export interface FileVerdict {
  readonly ok: boolean;
  readonly summary: string;
  /** What to fix, most useful first. */
  readonly problems: readonly string[];
}

const SHOWN = 20;

/** Line breaks in `text` from `from` up to `to`. */
function newlines(text: string, from: number, to: number): number {
  let n = 0;
  for (let i = text.indexOf("\n", from); i >= 0 && i < to; i = text.indexOf("\n", i + 1)) n += 1;
  return n;
}

/**
 * The line (1-based) on which the value at each path starts, for a text that parses. Keys are the
 * paths as JSON.
 */
export function pathLines(text: string): Map<string, number> {
  const lines = new Map<string, number>();
  const token = /"(?:[^"\\]|\\.)*"|[{}[\]:,]|[^\s{}[\]:,"]+/g;
  const stack: { list: boolean; at: number | string }[] = [];
  let line = 1;
  let seen = 0;
  let key: string | undefined;
  for (const m of text.matchAll(token)) {
    line += newlines(text, seen, m.index);
    seen = m.index;
    const t = m[0];
    const top = stack[stack.length - 1];
    if (t === "}" || t === "]") stack.pop();
    else if (t === ",") {
      if (top?.list) top.at = (top.at as number) + 1;
    } else if (t === ":") {
      if (top && key !== undefined) top.at = key;
    } else {
      // A string is a key when a colon follows it; it is not a value.
      if (t.startsWith('"') && /^\s*:/.test(text.slice(m.index + t.length))) {
        key = JSON.parse(t) as string;
        continue;
      }
      lines.set(JSON.stringify(stack.map((s) => s.at)), line);
      if (t === "{") stack.push({ list: false, at: "" });
      if (t === "[") stack.push({ list: true, at: 0 });
    }
  }
  return lines;
}

/** `tasks[2] (quiz-one) › reward.ep`: the path, with the id of each list entry it goes through. */
function where(doc: unknown, path: SchemaIssue["path"]): string {
  let node = doc;
  let out = "";
  for (const step of path) {
    node = (node as Record<string | number, unknown> | null | undefined)?.[step];
    if (typeof step === "number") {
      const id = (node as { id?: unknown } | null | undefined)?.id;
      out += `[${String(step)}]${typeof id === "string" ? ` (${id})` : ""}`;
    } else out += `${out === "" ? "" : "."}${step}`;
  }
  return out === "" ? "The file" : out;
}

/** Each way `doc` breaks the schemas, once, with its path and line. */
function schemaProblems(
  text: string,
  doc: unknown,
  schemas: readonly SchemaDoc[],
  versionSaid: boolean,
): readonly string[] {
  const lines = pathLines(text);
  const found = new Set<string>();
  for (const s of schemas) {
    for (const i of checkSchema(doc, JSON.parse(s.text) as Record<string, unknown>)) {
      // The version message already says what to do about "format" and "version".
      if (versionSaid && (i.path[0] === "version" || i.path[0] === "format")) continue;
      const line = lines.get(JSON.stringify(i.path));
      const at = line === undefined ? "" : ` (line ${String(line)})`;
      found.add(`${where(doc, i.path)}${at}: ${i.message}`);
    }
  }
  return [...found];
}

/** `doc` without the fields that files may still name and nothing reads: a character's `face`. */
function dropRetired(doc: unknown): unknown {
  const file = doc as { format?: unknown; characters?: unknown } | null;
  if (file?.format !== "9to5-characters" || !Array.isArray(file.characters)) return doc;
  const characters = (file.characters as unknown[]).map((character) => {
    const person = (character as { person?: unknown } | null)?.person;
    if (typeof person !== "object" || person === null || !("face" in person)) return character;
    const { face: _, ...rest } = person as Record<string, unknown>;
    return { ...(character as object), person: rest };
  });
  return { ...file, characters };
}

/**
 * Checks a file's text: JSON syntax, then its `format` and `version`, then the schema of the
 * format the file should have (`expected`, else its own).
 */
export function validateFile(name: string, text: string, expected?: string): FileVerdict {
  const syntax = checkJson(text);
  if (!syntax.ok) return { ok: false, summary: "Not valid JSON.", problems: [syntax.message] };
  const doc = dropRetired(upgradeAxisNames(JSON.parse(text) as unknown));
  const own = (doc as { format?: unknown } | null)?.format;
  const format = expected ?? (typeof own === "string" ? own : "");
  const wrongKind =
    typeof own === "string" && own !== format
      ? [`"format" is "${own}", but this file should be "${format}".`]
      : [];
  const version = checkVersions(new Map([[name, text]])).map((p) => p.message);
  const schemas = schemaDocsFor(format, doc);
  const checked = wrongKind.length ? [] : schemas;
  const issues = schemaProblems(text, doc, checked, version.length > 0);
  const problems = [...wrongKind, ...version, ...issues];
  const names = schemas.map((s) => s.name).join(" and ");
  if (problems.length === 0) {
    const summary = names
      ? `Valid: matches ${names}. Links between files are checked on Save.`
      : "Valid JSON. There is no schema for this file.";
    return { ok: true, summary, problems };
  }
  const count = `${String(problems.length)} problem${problems.length === 1 ? "" : "s"}`;
  const more = problems.length > SHOWN ? ` The first ${String(SHOWN)} are listed.` : "";
  return {
    ok: false,
    summary: `${count}${names ? ` against ${names}` : ""}.${more}`,
    problems: problems.slice(0, SHOWN),
  };
}
