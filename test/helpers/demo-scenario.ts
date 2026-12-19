import { readFileSync } from "node:fs";
import { loadScenario, type Scenario } from "../../src/workweek";

const DIR = "content/preset/work-week-demo/";
let cached: Scenario | undefined;

/**
 * The bundled Work Week Demo, loaded once per test file (the full load with the reachability check
 * is slow). Synthetic data only. Treat the result as read-only.
 */
export function demoScenario(): Scenario {
  if (cached) return cached;
  const load = loadScenario(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "setup.json",
    {
      finishes: "building-finishes.json",
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!load.scenario) throw new Error(`Demo failed to load: ${JSON.stringify(load.problems)}`);
  cached = load.scenario;
  return cached;
}
