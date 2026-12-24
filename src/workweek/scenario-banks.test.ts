import { describe, expect, it } from "vitest";
import { demoWorld } from "../../test/helpers/demo-world";
import { checkScenarioNames, forScenario } from "./scenario-banks";

describe("entries kept to some scenarios (SCR-1520)", () => {
  const files = demoWorld().files;
  const [first, second] = files.dialogueBank.linePools;
  const scoped = {
    ...files,
    dialogueBank: {
      ...files.dialogueBank,
      linePools: [{ ...first!, scenarios: ["one"] }, second!],
    },
  };

  it("leaves a scenario only its own entries and the unnamed ones", () => {
    expect(forScenario(scoped, { id: "one" }).dialogueBank.linePools).toHaveLength(2);
    expect(forScenario(scoped, { id: "two" }).dialogueBank.linePools).toEqual([second]);
  });

  it("reports a scenario the world does not have", () => {
    // The demo world's own entries name these two.
    const demo = [{ id: "alice" }, { id: "bob" }];
    expect(checkScenarioNames(scoped, [...demo, { id: "one" }])).toEqual([]);
    expect(checkScenarioNames(scoped, demo).map((p) => p.message)).toEqual([
      'Unknown scenario "one".',
    ]);
  });

  it("keeps a scenario its own day of a colleague, and reports a wrong name there (SCR-1521)", () => {
    const [who, ...others] = files.setup.colleaguePlacements;
    const [monday, ...rest] = who!.days;
    const days = [{ ...monday!, scenarios: ["one"] }, { ...monday!, scenarios: ["two"] }, ...rest];
    const doubled = {
      ...files,
      setup: { ...files.setup, colleaguePlacements: [{ ...who!, days }, ...others] },
    };
    const own = forScenario(doubled, { id: "two" }).setup.colleaguePlacements[0];
    expect(own?.days).toEqual([days[1], ...rest]);
    expect(checkScenarioNames(doubled, [{ id: "alice" }, { id: "bob" }]).map((p) => p.id)).toEqual([
      who!.id,
      who!.id,
    ]);
  });
});
