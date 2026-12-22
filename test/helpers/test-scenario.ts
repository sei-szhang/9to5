import { readFileSync } from "node:fs";
import { loadPackage, type Scenario } from "../../src/workweek";

/** A shipped test scenario (`content/test/<id>/`), loaded; throws on any problem. */
export function testScenario(id: string, variantId?: string): Scenario {
  const dir = `content/test/${id}/`;
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(dir + n, "utf8")) as unknown,
    `${id}.scnr`,
    {
      asset: (p) => new Uint8Array(readFileSync(dir + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
      ...(variantId ? { variantId } : {}),
    },
  );
  if (!load.scenario || load.problems.length > 0) throw new Error(JSON.stringify(load.problems));
  return load.scenario;
}
