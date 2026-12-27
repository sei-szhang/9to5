import { readFileSync } from "node:fs";
import { loadPackage, type World } from "../../src/workweek";

const DIR = "content/tutorial/full-world-test/";
const cached = new Map<string, World>();

/**
 * The bundled Full World Test, loaded once per test file and scenario (the full load with the
 * reachability check is slow). The first scenario (Alice) unless `scenarioId` names another.
 * Synthetic data only. Treat the result as read-only.
 */
export function demoWorld(scenarioId = "alice"): World {
  const hit = cached.get(scenarioId);
  if (hit) return hit;
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "full-world-test.world",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      scenarioId,
    },
  );
  if (!load.world) throw new Error(`Demo failed to load: ${JSON.stringify(load.problems)}`);
  cached.set(scenarioId, load.world);
  return load.world;
}
