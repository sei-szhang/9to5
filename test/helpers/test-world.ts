import { readFileSync } from "node:fs";
import { loadPackage, type World } from "../../src/workweek";

/** A shipped test world (`content/tutorial/<id>/`), loaded; throws on any problem. */
export function testWorld(id: string, scenarioId?: string): World {
  const dir = `content/tutorial/${id}/`;
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown,
    `${id}.world`,
    {
      asset: (p) => new Uint8Array(readFileSync(dir + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      ...(scenarioId ? { scenarioId } : {}),
    },
  );
  if (!load.world || load.problems.length > 0) throw new Error(JSON.stringify(load.problems));
  return load.world;
}

/** The world played over a whole week, for rules that need more days than a test world has. */
export function longer(world: World, days = 5): World {
  return { ...world, files: { ...world.files, days } };
}
