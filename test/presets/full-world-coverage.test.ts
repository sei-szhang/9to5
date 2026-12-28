import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { REPUTATION_MARKS, SOCIAL_MARKS } from "../../src/workweek";

/**
 * Coverage ratchet for the Full World Test (round 3, 14a): every property and every enum or
 * const value its schemas offer must appear somewhere in the world's files. A new schema
 * feature therefore fails this test until the Full World Test samples it (docs/spec/04-world-format.md).
 */
const ROOT = new URL("../../", import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, ROOT), "utf8");
const FOLDER = "content/tutorial/full-world-test/";

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const OTHER_FLOOR_WALKS = "Walks to another floor are in Tutorial: NPC behaviours (SCR-450).";
const ONE_SCALE =
  "A building has one scale method; the schema tests in test/plan sample the others (cad in docs/blueprint-spec).";
const DEFAULT_FIGURE =
  "Two scenarios cannot show all three values; medium and neutral are what an omitted field gives.";

const FLOOR_DAYS =
  "Two floors besides the start floor cannot show five days; the doors sample every unlock day.";

/** Schema keys that need no sample, each with the reason. */
const OWN_THOUGHTS =
  "A character's own thoughts have the shape of everyone's, sampled in full there.";
const marks = (topic: string, list: readonly number[]) =>
  [topic, ...list.map((m) => `${topic}/${String(m)}`)].map(
    (k) => [`characters/characters[]/thoughts/${k}`, OWN_THOUGHTS] as const,
  );

const EXEMPT: Readonly<Record<string, string>> = {
  ...Object.fromEntries([
    ...marks("reputation", REPUTATION_MARKS),
    ...["skill", "vibe", "power", "rules"].flatMap((t) => marks(t, SOCIAL_MARKS)),
  ]),
  "people-bank/personalities[]/color":
    "Only types from before capitals have a color of their own; the types here take theirs from their capitals.",
  "blueprint/building/scale/method = cad": ONE_SCALE,
  "blueprint/building/scale/method = door-width": ONE_SCALE,
  "blueprint/building/scale/method = known-measurement": ONE_SCALE,
  "setup/npcPlacements[]/walk/where/oneOf0/rooms[]/anyOf1/floorId": OTHER_FLOOR_WALKS,
  "setup/npcPlacements[]/walk/where/oneOf0/rooms[]/anyOf1/spaceId": OTHER_FLOOR_WALKS,
  "setup/npcPlacements[]/walk/where/oneOf1/rooms[]/anyOf1/floorId": OTHER_FLOOR_WALKS,
  "setup/npcPlacements[]/walk/where/oneOf1/rooms[]/anyOf1/spaceId": OTHER_FLOOR_WALKS,
  "blueprint/building/scale/method = scale-bar": ONE_SCALE,
  "characters/characters[]/person/height = medium": DEFAULT_FIGURE,
  "characters/characters[]/person/size = medium": DEFAULT_FIGURE,
  "access/floors[]/unlocksAt/day = mon": FLOOR_DAYS,
  "access/floors[]/unlocksAt/day = tue": FLOOR_DAYS,
  "access/floors[]/unlocksAt/day = thu": FLOOR_DAYS,
  "access/floors[]/unlocksAt/day = fri": FLOOR_DAYS,
  "scenarios/scenarios[]/difficulty = medium": "Two scenarios cannot show all four ratings.",
  "scenarios/scenarios[]/difficulty = extreme": "Two scenarios cannot show all four ratings.",
  ...Object.fromEntries(
    ["tue", "wed", "thu", "fri"].map((d) => [
      `scenarios/scenarios[]/socialFrom = ${d}`,
      "Social interaction is in the whole week here; Topple & Co. samples a later start.",
    ]),
  ),
  ...Object.fromEntries(
    [
      "",
      "/missCost",
      "/seconds",
      "/ppPerRight",
      "/paths",
      "/paths[]/finalTask",
      "/paths[]/trophy",
      "/paths[]/collectible",
    ].map((k) => [
      `scenarios/scenarios[]/challenge${k}`,
      "A Challenge changes the whole scenario; Tutorial: Challenge samples it (SCR-1630).",
    ]),
  ),
  ...Object.fromEntries(
    ["comic", "pixel", "storybook", "sketch", "noir", "papercraft", "cyber"].map((id) => [
      `world/style = ${id}`,
      "A world has one default style; Settings shows the others.",
    ]),
  ),
  ...Object.fromEntries(
    ["map", "tasks", "calendar", "directory", "me"].map((app) => [
      `world/startingPoint/apps/${app}/icon`,
      "These apps draw their icons; an icon here would replace the drawing in every picture.",
    ]),
  ),
  "player-schedule-setup/scenarios":
    "A scenario's own day list would repeat the whole week; Topple & Co. samples it.",
  "scenarios/scenarios[]/objectives[]/goHome/auto":
    "A day that ends by itself would cut the week short; the tutorials sample it (SCR-1972).",
  "building-finishes/decorationBank":
    "Superseded by library.decorationBank in the .world (the loader ignores it).",
};

function schemaOf(doc: Json): { name: string; schema: Json } {
  const format = String(doc.format).replace(/^9to5-/, "");
  if (format === "blueprint") {
    return {
      name: "blueprint",
      schema: JSON.parse(read("docs/blueprint-spec/9to5-blueprint.v3.schema.json")) as Json,
    };
  }
  if (format === "world") {
    return {
      name: "world",
      schema: JSON.parse(read("docs/schemas/world.v3.schema.json")) as Json,
    };
  }
  const file = `docs/schemas/${format}.v${String(doc.version)}.schema.json`;
  return { name: format, schema: JSON.parse(read(file)) as Json };
}

class Coverage {
  /** Every property and value the schema offers, and those the world uses. */
  readonly offered = new Set<string>();
  readonly used = new Set<string>();

  constructor(
    private readonly name: string,
    readonly top: Json,
  ) {}

  private resolve(s: unknown): unknown {
    let cur = s;
    while (isObject(cur) && typeof cur.$ref === "string") {
      let node: unknown = this.top;
      for (const part of cur.$ref.replace(/^#\//, "").split("/")) {
        node = (node as Json)[part];
      }
      cur = node;
    }
    return cur;
  }

  /** Branch `b` of a oneOf/anyOf fits `inst` unless a constant or enum property disagrees. */
  private fits(b: Json, inst: unknown): boolean {
    if (!isObject(inst)) return true;
    for (const [k, sub] of Object.entries((b.properties ?? {}) as Json)) {
      const s = this.resolve(sub);
      if (!isObject(s) || !(k in inst)) continue;
      if ("const" in s && s.const !== inst[k]) return false;
      if (Array.isArray(s.enum) && !s.enum.includes(inst[k])) return false;
    }
    return true;
  }

  private key(path: string, value?: string): string {
    return `${this.name}${path}${value === undefined ? "" : ` = ${value}`}`;
  }

  /** Records what the schema offers; `inst` is undefined when no document reaches this node. */
  visit(s0: unknown, path: string, inst: unknown, seen: ReadonlySet<unknown> = new Set()): void {
    const s = this.resolve(s0);
    if (!isObject(s) || seen.has(s)) return;
    const here = new Set(seen).add(s);
    const has = inst !== undefined;
    for (const kw of ["oneOf", "anyOf", "allOf"] as const) {
      const branches = s[kw];
      if (!Array.isArray(branches)) continue;
      branches.forEach((raw: unknown, i) => {
        const b = this.resolve(raw);
        const ok = isObject(b) && (kw === "allOf" || this.fits(b, inst));
        this.visit(
          raw,
          `${path}/${kw === "allOf" ? "" : `${kw}${String(i)}`}`,
          ok ? inst : undefined,
          here,
        );
      });
    }
    const values: unknown[] = Array.isArray(s.enum) ? s.enum : "const" in s ? [s.const] : [];
    if (values.length > 0 && !/\/(format|version)$/.test(path)) {
      for (const v of values) this.offered.add(this.key(path, String(v)));
      if (has && values.includes(inst))
        this.used.add(this.key(path, JSON.stringify(inst).replace(/^"|"$/g, "")));
    }
    for (const [k, sub] of Object.entries((s.properties ?? {}) as Json)) {
      if (k === "format" || k === "version") continue;
      const p = `${path}/${k}`;
      this.offered.add(this.key(p));
      const child = isObject(inst) ? inst[k] : undefined;
      if (child !== undefined) this.used.add(this.key(p));
      this.visit(sub, p, child, here);
    }
    if (s.items !== undefined) {
      const items = Array.isArray(inst) ? inst : [undefined];
      for (const x of items.length > 0 ? items : [undefined])
        this.visit(s.items, `${path}[]`, x, here);
    }
    if (isObject(s.additionalProperties)) {
      const entries = isObject(inst)
        ? Object.entries(inst).filter(([k]) => !(k in ((s.properties ?? {}) as Json)))
        : [];
      for (const [, v] of entries.length > 0 ? entries : [[undefined, undefined] as const]) {
        this.visit(s.additionalProperties, `${path}/*`, v, here);
      }
    }
  }
}

/** Every JSON file of the Full World Test, read through its `.world`. */
function worldDocs(): Json[] {
  const pkg = JSON.parse(read(`${FOLDER}full-world-test.world`)) as Json;
  const lib = pkg.library as Json;
  const files = new Set<string>([pkg.blueprint as string]);
  for (const v of Object.values(lib)) {
    if (typeof v === "string") files.add(v);
    else for (const p of v as { file: string }[]) files.add(p.file);
  }
  const scenariosFile = pkg.scenarios as string;
  files.add(scenariosFile);
  files.add(pkg.characters as string);
  const scenarios = JSON.parse(read(`${FOLDER}${scenariosFile}`)) as {
    scenarios: { config: Record<string, string> }[];
  };
  for (const scenario of scenarios.scenarios) {
    for (const f of Object.values(scenario.config)) files.add(f);
  }
  return [pkg, ...[...files].map((f) => JSON.parse(read(`${FOLDER}${f}`)) as Json)];
}

/** What the schemas offer and the world does not use, one line each. */
function coverage(): { missing: string[]; offered: Set<string> } {
  const offered = new Set<string>();
  const byName = new Map<string, Coverage>();
  const docsByName = new Map<string, Json[]>();
  for (const doc of worldDocs()) {
    const { name, schema } = schemaOf(doc);
    if (!byName.has(name)) byName.set(name, new Coverage(name, schema));
    docsByName.set(name, [...(docsByName.get(name) ?? []), doc]);
  }
  const missing: string[] = [];
  for (const [name, cov] of byName) {
    const schema = cov.top;
    cov.visit(schema, "", undefined);
    for (const doc of docsByName.get(name) ?? []) {
      const one = new Coverage(name, schema);
      one.visit(schema, "", doc);
      for (const k of one.used) cov.used.add(k);
    }
    // A bonus goal is a goal with an EP reward, so the goals' samples cover its kinds.
    const asGoal = (k: string): string =>
      k.replace("/bonus[]/", "/goals[]/").replace(/oneOf\d+\/ep$/, "ep");
    const used = new Set([...cov.used].map(asGoal));
    for (const k of cov.offered) {
      offered.add(k);
      // A scenario override holds the file's own shapes, which are sampled above.
      if (k.includes("/scenarios/*/")) continue;
      if (!used.has(asGoal(k)) && !(k in EXEMPT)) missing.push(k);
    }
  }
  return { missing: missing.sort(), offered };
}

describe("Full World Test coverage (round 3, 14a)", () => {
  it("samples every property and enum value its schemas offer", () => {
    const { missing } = coverage();
    expect(missing, `Add these to the Full World Test:\n${missing.join("\n")}`).toEqual([]);
  });

  it("covers every format that has a bundled schema, at its newest version", () => {
    const newest = new Map<string, number>();
    for (const f of readdirSync(new URL("docs/schemas/", ROOT))) {
      const m = /^([a-z-]+)\.v(\d+)\.schema\.json$/.exec(f);
      if (m?.[1] && m[2]) newest.set(m[1], Math.max(newest.get(m[1]) ?? 0, Number(m[2])));
    }
    const used = new Set(worldDocs().map((d) => `${schemaOf(d).name}.v${String(d.version)}`));
    // sudoku-puzzles-bank is the old name of puzzle-bank, kept for old files.
    newest.delete("sudoku-puzzles-bank");
    // A game's own schema is checked with its puzzle bank, not named by any file.
    for (const name of newest.keys()) if (name.endsWith("-puzzles-bank")) newest.delete(name);
    for (const [name, version] of newest) {
      expect(used.has(`${name}.v${String(version)}`), `${name} version ${String(version)}`).toBe(
        true,
      );
    }
  });

  it("every exemption names a real schema key", () => {
    const { offered } = coverage();
    for (const k of Object.keys(EXEMPT)) expect(offered.has(k), k).toBe(true);
  });
});
