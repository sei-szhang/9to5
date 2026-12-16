import { readFileSync, readdirSync } from "node:fs";
import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { polygonContains, type Vec2 } from "../../src/core";
import {
  DEFAULT_PROFILE,
  analyze,
  assemble,
  normalizeTexts,
  type FloorDraft,
} from "../../src/importer";

/**
 * Golden tests on the floor-plan extraction suite (`fixtures/suite`, scoring rules in its
 * `fixture-guide.md`): room and open-area seeds land in distinct rooms, every door is found at its
 * jamb pair, probes of one open area share a room, structures and shafts are obstacles, and each
 * stair assembly is found. OCR is not run (labels are covered in the browser).
 */

type Bbox = [number, number, number, number];
interface Expected {
  readonly rooms: Record<string, Vec2>;
  readonly open_areas: Record<string, Vec2>;
  readonly doors: readonly { readonly jambs: readonly [Vec2, Vec2] }[];
  readonly structures: readonly { readonly bbox: Bbox }[];
  readonly stairs: readonly { readonly bbox: Bbox }[];
  readonly shafts: readonly { readonly bbox: Bbox }[];
  readonly same_space_probes?: readonly (readonly Vec2[])[];
}

const DIR = new URL("../../fixtures/suite/", import.meta.url);
const STEMS = readdirSync(new URL("expected/", DIR))
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.replace(/\.json$/, ""));
const DOOR_TOLERANCE_PX = 8;
const drafts = new Map<string, FloorDraft>();

async function run(stem: string): Promise<FloorDraft> {
  const file = new URL(`inputs/${stem}.png`, DIR);
  const { data, info } = await sharp(readFileSync(file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const raster = { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
  const result = analyze({ raster, imageHash: stem, profile: DEFAULT_PROFILE });
  if (!result.ok) throw new Error(result.error.message);
  const a = result.value;
  const empty = a.text.crops.map((c) => ({ id: c.id, text: "", confidence: 0 }));
  return assemble(a, normalizeTexts(a.text.regions, empty, DEFAULT_PROFILE), "f1");
}

const expected = (stem: string): Expected =>
  JSON.parse(readFileSync(new URL(`expected/${stem}.json`, DIR), "utf8")) as Expected;
const center = (b: Bbox): Vec2 => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
const roomAt = (d: FloorDraft, p: Vec2): number =>
  d.rooms.findIndex((r) => polygonContains(r.polygon, p));
const obstacleAt = (d: FloorDraft, p: Vec2, kinds: readonly string[]): boolean =>
  d.obstacles.some((o) => kinds.includes(o.kind) && polygonContains(o.polygon, p));

describe("extraction suite", () => {
  beforeAll(async () => {
    for (const s of STEMS) drafts.set(s, await run(s));
  }, 120_000);
  const get = (s: string): FloorDraft => {
    const d = drafts.get(s);
    if (!d) throw new Error(`no draft for ${s}`);
    return d;
  };

  it.each(STEMS)("%s: each room and open area is its own room", (s) => {
    const d = get(s);
    const e = expected(s);
    const seeds = [...Object.values(e.rooms), ...Object.values(e.open_areas)];
    const hits = seeds.map((p) => roomAt(d, p));
    expect(hits.every((h) => h >= 0)).toBe(true);
    expect(new Set(hits).size).toBe(seeds.length);
  });

  it.each(STEMS)("%s: every door at its jamb pair, no extra doors", (s) => {
    const d = get(s);
    const e = expected(s);
    for (const door of e.doors) {
      const [a, b] = door.jambs;
      const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const near = d.doors.some(
        (x) => Math.hypot(x.center[0] - mid[0], x.center[1] - mid[1]) <= DOOR_TOLERANCE_PX,
      );
      expect(near, `door at ${mid.join(",")}`).toBe(true);
    }
    expect(d.doors.length).toBe(e.doors.length);
  });

  it.each(STEMS)("%s: open-area probes share one room", (s) => {
    const d = get(s);
    for (const group of expected(s).same_space_probes ?? []) {
      const rooms = new Set(group.map((p) => roomAt(d, p)));
      expect(rooms.size).toBe(1);
      expect(rooms.has(-1)).toBe(false);
    }
  });

  it.each(STEMS)("%s: structures, shafts and stairs are obstacles", (s) => {
    const d = get(s);
    const e = expected(s);
    for (const st of e.structures) {
      expect(obstacleAt(d, center(st.bbox), ["column"]), `structure ${st.bbox.join(",")}`).toBe(
        true,
      );
    }
    for (const sh of e.shafts) expect(obstacleAt(d, center(sh.bbox), ["shaft"])).toBe(true);
    for (const st of e.stairs) {
      expect(obstacleAt(d, center(st.bbox), ["stair-treads"]), `stairs ${st.bbox.join(",")}`).toBe(
        true,
      );
    }
  });
});
