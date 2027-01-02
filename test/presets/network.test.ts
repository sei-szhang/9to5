import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { PeopleBank } from "../../src/workweek";

const worlds = (shelf: string): string[] =>
  readdirSync(`content/${shelf}`, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => `content/${shelf}/${d.name}`);

const bank = (world: string): PeopleBank =>
  JSON.parse(readFileSync(`${world}/lib/people-bank.json`, "utf8")) as PeopleBank;

describe("Who can be networked with in the shipped worlds (SCR-2670)", () => {
  it.each(worlds("story"))("%s: everyone, by their personality", (world) => {
    const { people, personalities } = bank(world);
    for (const p of people) {
      const type = personalities.find((x) => x.id === p.personalityId);
      const colors = type?.capital ? [type.capital] : (type?.capitals ?? []);
      const axes = p.network?.needs.map((n) => n.axis) ?? [];
      if (colors.length > 0) expect(axes.sort(), p.id).toEqual([...colors].sort());
      // A neutral person asks little.
      else {
        const [need] = p.network?.needs ?? [];
        expect(Math.abs(need?.min ?? need?.max ?? 99), p.id).toBeLessThanOrEqual(5);
      }
    }
  });

  it.each(worlds("challenge"))("%s: nobody", (world) => {
    expect(bank(world).people.filter((p) => p.network)).toEqual([]);
  });
});
