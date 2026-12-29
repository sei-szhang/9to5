/**
 * What NPCs say in the story worlds (SCR-2510): lines about what the player has done wait for a
 * task of their own scenario, and every greeting fits its speech bubble.
 */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUBBLE_MAX_CHARS } from "../../src/game/chat";

interface Line {
  text: string;
  after?: string[];
}
interface Scoped {
  scenarios?: string[];
}
interface Offered {
  taskId?: string;
}

const ROOT = "content/story/";
const worlds = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

const read = (world: string, path: string): unknown =>
  JSON.parse(readFileSync(`${ROOT}${world}/${path}`, "utf8"));

type Days = { emails: { offers?: Offered[] }[] }[];
interface Scenarios {
  scenarios: { id: string }[];
}
interface Schedule {
  days: Days;
  scenarios: Record<string, { days: Days }>;
}
interface Setup {
  npcPlacements: { days: (Scoped & { offer?: Offered })[] }[];
}
interface Dialogue {
  linePools: (Scoped & { id: string; personId: string; use: string; lines: Line[] })[];
}
interface Characters {
  characters: { firstName: string }[];
}

/** The tasks each scenario offers by mail or through a person. */
function tasksOf(world: string): Map<string, Set<string>> {
  const ids = (read(world, "cfg/scenarios.json") as Scenarios).scenarios.map((s) => s.id);
  const schedule = read(world, "cfg/player-schedule-setup.json") as Schedule;
  const setup = read(world, "cfg/setup.json") as Setup;
  return new Map(
    ids.map((id) => {
      const days = schedule.scenarios[id]?.days ?? schedule.days;
      const mailed = days.flatMap((d) => d.emails.flatMap((e) => e.offers ?? []));
      const asked = setup.npcPlacements
        .flatMap((c) => c.days)
        .filter((d) => d.scenarios?.includes(id) ?? true)
        .map((d) => d.offer ?? {});
      return [id, new Set([...mailed, ...asked].flatMap((o) => o.taskId ?? []))];
    }),
  );
}

describe.each(worlds)("the lines of %s", (world) => {
  const pools = (read(world, "lib/dialogue-bank.json") as Dialogue).linePools;
  const tasks = tasksOf(world);

  it("only wait for tasks of the scenario that says them", () => {
    for (const pool of pools)
      for (const sid of pool.scenarios ?? tasks.keys())
        for (const id of pool.lines.flatMap((l) => l.after ?? []))
          expect(tasks.get(sid)?.has(id), `${pool.id} in ${sid}: ${id}`).toBe(true);
  });

  it("give everyone a greeting about finished work in every scenario", () => {
    const people = new Set(pools.map((p) => p.personId));
    for (const sid of tasks.keys())
      for (const person of people) {
        const earned = pools
          .filter((p) => p.use === "greeting" && p.personId === person)
          .filter((p) => p.scenarios?.includes(sid) ?? true)
          .flatMap((p) => p.lines)
          .filter((l) => l.after);
        expect(earned.length, `${person} in ${sid}`).toBeGreaterThan(0);
      }
  });

  it("keep greetings short enough for a speech bubble", () => {
    const cast = (read(world, "cfg/characters.json") as Characters).characters;
    const names = cast.map((c) => c.firstName);
    const longest = names.reduce((a, b) => (b.length > a.length ? b : a));
    for (const pool of pools.filter((p) => p.use === "greeting"))
      for (const { text } of pool.lines) {
        const said = text.includes("{first}")
          ? text.replaceAll("{first}", longest)
          : `${longest}! ${text}`;
        expect(said.length, said).toBeLessThanOrEqual(BUBBLE_MAX_CHARS);
      }
  });
});
