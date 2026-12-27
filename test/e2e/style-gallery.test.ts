import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage } from "../../src/workweek";

const DIR = "content/tutorial/tutorial-style-gallery/";
const read = (n: string): unknown => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown;

/** The world used to compare rendering styles: it has to keep one of everything on show. */
describe("style gallery test world", () => {
  it("loads cleanly", () => {
    const load = loadPackage((n) => read(n), "tutorial-style-gallery.world", {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    });
    expect(load.problems).toEqual([]);
    expect(load.world).toBeDefined();
  });

  it("shows every object it defines and every kind of clothing", () => {
    const { definitions } = read("lib/furnishing-bank.json") as {
      definitions: { id: string }[];
    };
    const { placements } = read("cfg/furnishings.json") as {
      placements: { furnishingId: string }[];
    };
    const placed = new Set(placements.map((p) => p.furnishingId));
    expect(definitions.filter((d) => !placed.has(d.id))).toEqual([]);

    const { people } = read("lib/people-bank.json") as {
      people: { person: { top: string; bottom: string } }[];
    };
    expect(new Set(people.map((p) => p.person.top)).size).toBe(6);
    expect(new Set(people.map((p) => p.person.bottom)).size).toBe(4);
  });
});
