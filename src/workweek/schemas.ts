import { z } from "zod";
import type { ScenarioProblem } from "./types";

/** The Work Week JSON schemas (docs/workweek/schemas), embedded in the build. */
const SCHEMA_FILES = import.meta.glob<Record<string, unknown>>(
  "../../docs/workweek/schemas/*.schema.json",
  { eager: true, import: "default" },
);

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** `{ required: [...] }` and nothing else. */
function onlyRequired(v: unknown): boolean {
  return isObject(v) && Object.keys(v).length === 1 && Array.isArray(v.required);
}

/**
 * Drops the two keyword forms Zod's JSON Schema import cannot express: `not: { required }` (an
 * asset path and a model key together) and `oneOf` of bare `required` lists (exactly one of `at`
 * and `atPct`). {@link checkFieldPairs} applies both rules by hand.
 */
export function adaptSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(adaptSchema);
  if (!isObject(node)) return node;
  const out: Json = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === "not" && onlyRequired(value)) continue;
    if (key === "oneOf" && Array.isArray(value) && value.every(onlyRequired)) continue;
    if (key === "$schema") continue;
    out[key] = adaptSchema(value);
  }
  return out;
}

const compiled = new Map<string, z.ZodType>();

/** The validator for `format` at `version` (e.g. "9to5-setup", 2), if its schema is bundled. */
export function schemaFor(format: string, version: number): z.ZodType | undefined {
  const name = `${format.replace(/^9to5-/, "")}.v${String(version)}`;
  const cached = compiled.get(name);
  if (cached) return cached;
  const entry = Object.entries(SCHEMA_FILES).find(([path]) =>
    path.endsWith(`/${name}.schema.json`),
  );
  if (!entry) return undefined;
  const schema = z.fromJSONSchema(adaptSchema(entry[1]) as Parameters<typeof z.fromJSONSchema>[0]);
  compiled.set(name, schema);
  return schema;
}

/**
 * Checks one document against the schema named by its own `format` and `version`, which must be
 * `expected` (the format the setup gives the file). Returns the problems, none when it is valid.
 */
export function checkDocument(
  file: string,
  doc: unknown,
  expected: string,
  extraSchema?: string,
): ScenarioProblem[] {
  if (!isObject(doc)) return [{ file, id: undefined, message: "The file is not a JSON object." }];
  const format = doc.format;
  const version = doc.version;
  if (format !== expected) {
    return [
      {
        file,
        id: undefined,
        message: `Expected format "${expected}" but found ${JSON.stringify(format)}.`,
      },
    ];
  }
  const names = [expected, ...(extraSchema ? [extraSchema] : [])];
  const problems: ScenarioProblem[] = [];
  for (const name of names) {
    const schema = typeof version === "number" ? schemaFor(name, version) : undefined;
    if (!schema) {
      problems.push({
        file,
        id: undefined,
        message: `${name} version ${JSON.stringify(version)} is not supported.`,
      });
      continue;
    }
    const result = schema.safeParse(doc);
    if (!result.success)
      problems.push(...result.error.issues.slice(0, 5).map((i) => issue(file, i)));
  }
  return problems;
}

function issue(file: string, i: z.core.$ZodIssue): ScenarioProblem {
  const path = i.path.map(String).join(".");
  return { file, id: undefined, message: `${path ? `${path}: ` : ""}${i.message}` };
}

const SCHEMA_NAME = /\/([a-z-]+)\.v(\d+)\.schema\.json$/;

/** The bundled schema documents as `{ format, version, doc }`, formats spelled `9to5-<name>`. */
export function bundledSchemas(): readonly { format: string; version: number; doc: Json }[] {
  const out: { format: string; version: number; doc: Json }[] = [];
  for (const [path, doc] of Object.entries(SCHEMA_FILES)) {
    const m = SCHEMA_NAME.exec(path);
    if (m?.[1] && m[2]) out.push({ format: `9to5-${m[1]}`, version: Number(m[2]), doc });
  }
  return out;
}

/** The newest bundled schema version of `format`, or undefined when none is bundled. */
export function latestVersion(format: string): number | undefined {
  const versions = bundledSchemas()
    .filter((s) => s.format === format)
    .map((s) => s.version);
  return versions.length > 0 ? Math.max(...versions) : undefined;
}
