/**
 * A JSON Schema check that explains itself, for the editor's Validate JSON button. It covers the
 * keywords the bundled 9to5 schemas use (no code generation, which the page's CSP forbids).
 */
export interface SchemaIssue {
  readonly path: readonly (string | number)[];
  readonly message: string;
}

type Path = SchemaIssue["path"];
type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The id pattern of the schemas, worded for people. */
const ID_PATTERN = "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$";

const show = (v: unknown): string => {
  const s = v === undefined ? "nothing" : JSON.stringify(v);
  return s.length > 60 ? `${s.slice(0, 57)}...` : s;
};

function typeOf(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

const TYPE_WORDS: Readonly<Record<string, string>> = {
  object: "an object { }",
  array: "a list [ ]",
  string: "text in quotes",
  number: "a number",
  integer: "a whole number",
  boolean: "true or false",
  null: "null",
};

function hasType(v: unknown, type: string): boolean {
  if (type === "integer") return Number.isInteger(v);
  return typeOf(v) === type;
}

/** Edits needed to turn one short word into another, for "did you mean". */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const swap = (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1);
      next[j] = Math.min((row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1, swap);
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

function meant(word: string, choices: readonly string[]): string {
  const close = choices.find((c) => distance(word.toLowerCase(), c.toLowerCase()) <= 2);
  return close === undefined ? "" : ` Did you mean "${close}"?`;
}

interface Ctx {
  readonly root: Json;
  readonly out: SchemaIssue[];
}

function add(ctx: Ctx, path: Path, message: string): void {
  ctx.out.push({ path, message });
}

/** The issues of `value` against `schema`, in document order. */
export function checkSchema(value: unknown, schema: Json): SchemaIssue[] {
  const ctx: Ctx = { root: schema, out: [] };
  walk(ctx, value, schema, []);
  return ctx.out;
}

function resolve(ctx: Ctx, schema: Json): Json {
  const ref = schema.$ref;
  if (typeof ref !== "string") return schema;
  let node: unknown = ctx.root;
  for (const part of ref.replace(/^#\//, "").split("/"))
    node = isObject(node) ? node[part] : undefined;
  return isObject(node) ? node : {};
}

function walk(ctx: Ctx, value: unknown, raw: Json, path: Path): void {
  const schema = resolve(ctx, raw);
  if ("const" in schema && value !== schema.const) {
    add(ctx, path, `must be ${show(schema.const)}, but is ${show(value)}.`);
    return;
  }
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    const words = schema.enum.filter((e): e is string => typeof e === "string");
    const hint = typeof value === "string" ? meant(value, words) : "";
    const list = schema.enum.map(show).join(", ");
    add(ctx, path, `must be one of ${list}, but is ${show(value)}.${hint}`);
    return;
  }
  if (typeof schema.type === "string" && !hasType(value, schema.type)) {
    const want = TYPE_WORDS[schema.type] ?? schema.type;
    add(ctx, path, `must be ${want}, but is ${show(value)}.`);
    return;
  }
  if (typeof value === "string") checkText(ctx, value, schema, path);
  else if (typeof value === "number") checkNumber(ctx, value, schema, path);
  else if (Array.isArray(value)) checkList(ctx, value, schema, path);
  else if (isObject(value)) checkObject(ctx, value, schema, path);
  checkCombined(ctx, value, schema, path);
}

function checkText(ctx: Ctx, value: string, schema: Json, path: Path): void {
  const { minLength, maxLength, pattern } = schema;
  if (typeof minLength === "number" && value.length < minLength)
    add(ctx, path, value === "" ? "must not be empty." : `is shorter than ${String(minLength)}.`);
  if (typeof maxLength === "number" && value.length > maxLength)
    add(ctx, path, `is ${String(value.length)} characters; at most ${String(maxLength)}.`);
  if (typeof pattern === "string" && !new RegExp(pattern, "u").test(value)) {
    const want =
      pattern === ID_PATTERN
        ? "lower-case words joined by dashes, such as front-desk"
        : `text matching ${pattern}`;
    add(ctx, path, `must be ${want}, but is ${show(value)}.`);
  }
}

const LIMITS = [
  ["minimum", "at least", (v: number, l: number) => v < l],
  ["maximum", "at most", (v: number, l: number) => v > l],
  ["exclusiveMinimum", "more than", (v: number, l: number) => v <= l],
  ["exclusiveMaximum", "less than", (v: number, l: number) => v >= l],
] as const;

function checkNumber(ctx: Ctx, value: number, schema: Json, path: Path): void {
  for (const [key, words, broken] of LIMITS) {
    const limit = schema[key];
    if (typeof limit === "number" && broken(value, limit))
      add(ctx, path, `must be ${words} ${String(limit)}, but is ${String(value)}.`);
  }
}

function checkList(ctx: Ctx, value: unknown[], schema: Json, path: Path): void {
  const { minItems, maxItems, uniqueItems, items, prefixItems } = schema;
  const has = `has ${String(value.length)} entries`;
  if (typeof minItems === "number" && value.length < minItems)
    add(ctx, path, `${has}; it needs at least ${String(minItems)}.`);
  if (typeof maxItems === "number" && value.length > maxItems)
    add(ctx, path, `${has}; at most ${String(maxItems)} are allowed.`);
  if (uniqueItems === true) {
    const seen = new Set<string>();
    value.forEach((v, i) => {
      const key = JSON.stringify(v);
      if (seen.has(key)) add(ctx, [...path, i], `repeats ${show(v)}; entries must differ.`);
      seen.add(key);
    });
  }
  const first = Array.isArray(prefixItems) ? prefixItems : [];
  value.forEach((v, i) => {
    const s: unknown = first[i] ?? items;
    if (isObject(s)) walk(ctx, v, s, [...path, i]);
  });
}

function checkObject(ctx: Ctx, value: Json, schema: Json, path: Path): void {
  const props = isObject(schema.properties) ? schema.properties : {};
  const required = Array.isArray(schema.required) ? (schema.required as string[]) : [];
  for (const key of required) if (!(key in value)) add(ctx, path, `is missing the field "${key}".`);
  if (typeof schema.minProperties === "number" && Object.keys(value).length < schema.minProperties)
    add(ctx, path, `needs at least ${String(schema.minProperties)} fields.`);
  const extra = schema.additionalProperties;
  for (const [key, v] of Object.entries(value)) {
    const s = props[key];
    if (isObject(s)) walk(ctx, v, s, [...path, key]);
    else if (extra === false) {
      const unused = Object.keys(props).filter((p) => !(p in value));
      add(ctx, [...path, key], `is not a field the schema allows.${meant(key, unused)}`);
    } else if (isObject(extra)) walk(ctx, v, extra, [...path, key]);
  }
}

/** The field names of a `{ "required": [...] }` rule and nothing else. */
function requiredOnly(s: unknown): string[] | undefined {
  return isObject(s) && Object.keys(s).length === 1 && Array.isArray(s.required)
    ? (s.required as string[])
    : undefined;
}

function checkCombined(ctx: Ctx, value: unknown, schema: Json, path: Path): void {
  const not = requiredOnly(schema.not);
  if (not && isObject(value) && not.every((k) => k in value))
    add(ctx, path, `cannot have both ${not.map((k) => `"${k}"`).join(" and ")}.`);
  const exact = Array.isArray(schema.oneOf);
  const list: unknown = exact ? schema.oneOf : schema.anyOf;
  if (!Array.isArray(list)) return;
  const fields = list.map(requiredOnly);
  if (fields.every((f) => f !== undefined)) {
    const count = fields.filter((f) => isObject(value) && f.every((k) => k in value)).length;
    const names = fields.map((f) => `"${f.join(" + ")}"`).join(" or ");
    if (count === 0) add(ctx, path, `needs ${names}.`);
    else if (exact && count > 1) add(ctx, path, `can have only one of ${names}.`);
    return;
  }
  checkBranches(ctx, value, list.filter(isObject), path);
}

/** The fixed values a branch names, such as `type: "talk"`, which say which shape was meant. */
function tags(branch: Json): [string, unknown][] {
  const props = isObject(branch.properties) ? branch.properties : {};
  return Object.entries(props).flatMap(([k, s]) =>
    isObject(s) && "const" in s ? [[k, s.const] as [string, unknown]] : [],
  );
}

/** Of several shapes, reports the problems of the one the value's tag names, else the closest. */
function checkBranches(ctx: Ctx, value: unknown, branches: Json[], path: Path): void {
  const results = branches.map((b) => {
    const sub: Ctx = { root: ctx.root, out: [] };
    walk(sub, value, b, path);
    return sub.out;
  });
  if (results.some((r) => r.length === 0)) return;
  const tagKey = tags(branches[0] ?? {})[0]?.[0];
  if (tagKey !== undefined && isObject(value)) {
    const found = branches.findIndex((b) =>
      tags(b).some(([k, v]) => k === tagKey && value[k] === v),
    );
    if (found >= 0) {
      ctx.out.push(...(results[found] ?? []));
      return;
    }
    const known = branches.flatMap((b) => tags(b).filter(([k]) => k === tagKey));
    const words = known.map(([, v]) => show(v)).join(", ");
    add(ctx, [...path, tagKey], `must be one of ${words}, but is ${show(value[tagKey])}.`);
    return;
  }
  const closest = [...results].sort((a, b) => a.length - b.length)[0];
  ctx.out.push(...(closest ?? []));
}
