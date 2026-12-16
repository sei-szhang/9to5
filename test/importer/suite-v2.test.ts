import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { polygonContains, type Vec2 } from "../../src/core";
import {
  DEFAULT_PROFILE,
  analyze,
  assemble,
  normalizeTexts,
  type FloorDraft,
} from "../../src/importer";

/**
 * Ratchet on the 41-case suite (`fixtures/suite-v2`, from the human, issue #2): per case, how many
 * room seeds own a room of their own, how many expected doors and passages are found (8 px), how
 * many open-area seeds are absorbed into a room, and how many extra doors. Scores may only improve
 * on `baseline.json`; run with UPDATE_SUITE=1 to record a better baseline.
 */
interface Expected {
  readonly rooms: Record<string, Vec2>;
  readonly open_areas?: Record<string, Vec2>;
  readonly doors?: readonly { readonly jambs: readonly [Vec2, Vec2] }[];
  readonly passages?: readonly { readonly jambs: readonly [Vec2, Vec2] }[];
}
interface Score {
  rooms: number;
  doors: number;
  absorbed: number;
  extra: number;
}

const DIR = new URL("../../fixtures/suite-v2/", import.meta.url);
const BASELINE = new URL("baseline.json", DIR);
const STEMS = readdirSync(new URL("expected/", DIR))
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.replace(/\.json$/, ""));

async function run(stem: string): Promise<FloorDraft> {
  const { data, info } = await sharp(readFileSync(new URL(`inputs/${stem}.png`, DIR)))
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

function score(d: FloorDraft, e: Expected): Score {
  const owner = (p: Vec2): number[] =>
    d.rooms.flatMap((r, i) => (polygonContains(r.polygon, p) ? [i] : []));
  const owned = new Set<number>();
  let rooms = 0;
  for (const seed of Object.values(e.rooms)) {
    const m = owner(seed);
    if (m.length === 1 && m[0] !== undefined && !owned.has(m[0])) rooms += 1;
    if (m[0] !== undefined) owned.add(m[0]);
  }
  let absorbed = 0;
  for (const seed of Object.values(e.open_areas ?? {})) {
    if (owner(seed).some((i) => owned.has(i))) absorbed += 1;
  }
  const used = new Set<number>();
  let doors = 0;
  for (const x of [...(e.doors ?? []), ...(e.passages ?? [])]) {
    const c: Vec2 = [(x.jambs[0][0] + x.jambs[1][0]) / 2, (x.jambs[0][1] + x.jambs[1][1]) / 2];
    let best = -1;
    let bestD = 8;
    d.doors.forEach((door, i) => {
      const dd = Math.hypot(door.center[0] - c[0], door.center[1] - c[1]);
      if (!used.has(i) && dd <= bestD) [best, bestD] = [i, dd];
    });
    if (best >= 0) {
      used.add(best);
      doors += 1;
    }
  }
  return { rooms, doors, absorbed, extra: d.doors.length - used.size };
}

describe("41-case suite ratchet", () => {
  it("does not regress on any case", async () => {
    const baseline: Record<string, Score> = existsSync(BASELINE)
      ? (JSON.parse(readFileSync(BASELINE, "utf8")) as Record<string, Score>)
      : {};
    const now: Record<string, Score> = {};
    for (const stem of STEMS) {
      const e = JSON.parse(readFileSync(new URL(`expected/${stem}.json`, DIR), "utf8")) as Expected;
      now[stem] = score(await run(stem), e);
    }
    if (process.env.UPDATE_SUITE) writeFileSync(BASELINE, `${JSON.stringify(now, null, 1)}\n`);
    for (const stem of STEMS) {
      const b = baseline[stem];
      const s = now[stem];
      if (!b || !s) continue;
      expect.soft(s.rooms, `${stem} rooms`).toBeGreaterThanOrEqual(b.rooms);
      expect.soft(s.doors, `${stem} doors`).toBeGreaterThanOrEqual(b.doors);
      expect.soft(s.absorbed, `${stem} absorbed open areas`).toBeLessThanOrEqual(b.absorbed);
      expect.soft(s.extra, `${stem} extra doors`).toBeLessThanOrEqual(b.extra);
    }
  }, 600_000);
});
