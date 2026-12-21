import { readFileSync } from "node:fs";
import { loadPackage, type Scenario } from "../../src/workweek";

const DIR = "content/preset/full-scenario-test/";
const cached = new Map<string, Scenario>();

/**
 * The bundled Full Scenario Test, loaded once per test file and variant (the full load with the
 * reachability check is slow). The first variant (Alice) unless `variantId` names another.
 * Synthetic data only. Treat the result as read-only.
 */
export function demoScenario(variantId = "alice"): Scenario {
  const hit = cached.get(variantId);
  if (hit) return hit;
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "full-scenario-test.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      variantId,
    },
  );
  if (!load.scenario) throw new Error(`Demo failed to load: ${JSON.stringify(load.problems)}`);
  cached.set(variantId, load.scenario);
  return load.scenario;
}
