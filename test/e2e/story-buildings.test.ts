import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONNECTOR_LABEL_RADIUS_M } from "../../src/world/connector-spot";

type Vec = [number, number];
interface Blueprint {
  floors: { id: string; walls: { points: Vec[] }[]; spaces: { polygon: Vec[] }[] }[];
  connectors: { id: string; stops: { floor: string; at: Vec }[] }[];
}

const blueprintOf = (dir: string): Blueprint =>
  JSON.parse(readFileSync(`${dir}/bp/blueprint.json`, "utf8")) as Blueprint;

/** The story worlds in the order they are played up (story-worlds.md, "Sizes"). */
const STORY = [
  "topple-and-co",
  "two-names",
  "little-museum",
  "capeside",
  "millwheel-bakery",
  "bitmap-basement",
  "harbor-gazette",
  "skyport-nine",
];

/** Square meters of every room on every floor. */
function area(spec: Blueprint): number {
  const of = (p: Vec[]): number =>
    Math.abs(
      p.reduce((sum, [x, y], i) => {
        const [u, v] = p[(i + 1) % p.length] ?? [0, 0];
        return sum + x * v - u * y;
      }, 0),
    ) / 2;
  return spec.floors.reduce((a, f) => a + f.spaces.reduce((b, s) => b + of(s.polygon), 0), 0);
}

function distance([px, py]: Vec, [a, b]: Vec[]): number {
  const [ax, ay] = a ?? [0, 0];
  const [bx, by] = b ?? [0, 0];
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

const inside = ([x, y]: Vec, poly: Vec[]): boolean =>
  poly.reduce((odd, [ax, ay], i) => {
    const [bx, by] = poly[(i + poly.length - 1) % poly.length] ?? [0, 0];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd;
  }, false);

describe("story buildings", () => {
  it("has one of every story world in the order", () => {
    const found = readdirSync("content/story", { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
    expect(found.sort()).toEqual([...STORY].sort());
  });

  it("grows from Topple, the smallest, to Skyport Nine, the largest", () => {
    const sizes = STORY.map((name) => area(blueprintOf(`content/story/${name}`)));
    for (let i = 1; i < sizes.length; i += 1)
      expect(sizes[i], STORY[i]).toBeGreaterThan(sizes[i - 1] ?? 0);
  });

  const worlds = ["story", "challenge", "tutorial"]
    .flatMap((g) => readdirSync(`content/${g}`).map((w) => `content/${g}/${w}`))
    .filter((dir) => existsSync(`${dir}/bp/blueprint.json`));

  it.each(worlds)("keeps the stairs and lift icons of %s inside their room", (dir) => {
    const spec = blueprintOf(dir);
    for (const c of spec.connectors)
      for (const stop of c.stops) {
        const floor = spec.floors.find((f) => f.id === stop.floor);
        const where = `${c.id} on ${stop.floor}`;
        expect(
          floor?.spaces.some((s) => inside(stop.at, s.polygon)),
          where,
        ).toBe(true);
        const clear = Math.min(...(floor?.walls ?? []).map((w) => distance(stop.at, w.points)));
        expect(clear, where).toBeGreaterThanOrEqual(CONNECTOR_LABEL_RADIUS_M);
      }
  });
});
