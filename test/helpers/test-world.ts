import { existsSync, readFileSync } from "node:fs";
import { loadPackage, type World } from "../../src/workweek";

/** A file of a fixture world, or of the tutorial of that name when the fixture does not carry it. */
export function fixtureAsset(name: string): (path: string) => Uint8Array {
  const dir = `test/fixtures/worlds/${name}/`;
  const shipped = `content/tutorial/tutorial-${name}/`;
  return (p) => new Uint8Array(readFileSync((existsSync(dir + p) ? dir : shipped) + p));
}

function load(
  dir: string,
  file: string,
  asset: (path: string) => Uint8Array,
  scenarioId?: string,
): World {
  const result = loadPackage((n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown, file, {
    asset,
    now: "2000-01-01T00:00:00.000Z",
    appVersion: "test",
    ...(scenarioId ? { scenarioId } : {}),
  });
  if (!result.world || result.problems.length > 0) throw new Error(JSON.stringify(result.problems));
  return result.world;
}

/** A shipped tutorial world (`content/tutorial/<id>/`), loaded; throws on any problem. */
export function testWorld(id: string, scenarioId?: string): World {
  const dir = `content/tutorial/${id}/`;
  return load(dir, `${id}.world`, (p) => new Uint8Array(readFileSync(dir + p)), scenarioId);
}

/**
 * A frozen world under `test/fixtures/worlds/<name>/`, for engine tests that need more than a
 * tutorial teaches. Pictures and sounds it does not carry come from the tutorial of that name.
 */
export function fixtureWorld(name: string, scenarioId?: string): World {
  const dir = `test/fixtures/worlds/${name}/`;
  return load(dir, `${name}.world`, fixtureAsset(name), scenarioId);
}

/** The world played over a whole week, for rules that need more days than a test world has. */
export function longer(world: World, days = 5): World {
  return { ...world, files: { ...world.files, days } };
}
