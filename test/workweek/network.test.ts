import { describe, expect, it } from "vitest";
import {
  NETWORK_STEP,
  requirementsOf,
  WorkWeekRun,
  zeroScores,
  type ScenarioRules,
} from "../../src/workweek";
import { demoWorld } from "../helpers/demo-world";

const DEVON = "devon-at-office";

/** The demo world with Devon networkable at Power 5 or more. */
function run(rules: ScenarioRules = {}) {
  const files = demoWorld().files;
  const people = files.peopleBank.people.map((p) =>
    p.id === "devon"
      ? { ...p, network: { needs: [{ axis: "power" as const, min: 5 }], line: "Call me." } }
      : p,
  );
  const world = { ...files, peopleBank: { ...files.peopleBank, people } };
  return new WorkWeekRun(world, 1, new Map(), undefined, rules);
}

const power = (n: number): ScenarioRules => ({ start: { social: { power: n } } });

describe("Networking (SCR-2670)", () => {
  it("asks at least min and at most max, further from zero on a harder scenario", () => {
    const needs = [
      { axis: "skill" as const, min: 10 },
      { axis: "vibe" as const, max: -4 },
    ];
    const social = { ...zeroScores(), skill: 12, vibe: -6 };
    expect(requirementsOf(needs, social, 0).map((n) => n.met)).toEqual([true, true]);
    expect(requirementsOf(needs, social, NETWORK_STEP.medium)).toEqual([
      { axis: "skill", op: "min", value: 13, met: false },
      { axis: "vibe", op: "max", value: -7, met: false },
    ]);
  });

  it("takes the scenario's step in place of the difficulty's (SCR-2672)", () => {
    const need = (rules: ScenarioRules) => run(rules).networkNeeds(DEVON)?.[0]?.value;
    const easy = need(power(0)) ?? 0;
    expect(need({ ...power(0), difficulty: "hard" })).toBe(easy + NETWORK_STEP.hard);
    expect(need({ ...power(0), difficulty: "hard", networkStep: 2 })).toBe(easy + 2);
  });

  it("networks once the need is met, once only, and tells the listeners", () => {
    const r = run(power(5));
    const told: string[] = [];
    r.onNetworked((n) => told.push(n.personId));
    expect(r.network(DEVON)).toBe("Call me.");
    expect(r.isNetworked(DEVON)).toBe(true);
    expect(r.networkNeeds(DEVON)).toBeUndefined();
    expect(r.network(DEVON)).toBeUndefined();
    expect(told).toEqual(["devon"]);
  });

  it("stays locked while a need is short", () => {
    const r = run(power(4));
    expect(r.networkNeeds(DEVON)).toEqual([{ axis: "power", op: "min", value: 5, met: false }]);
    expect(r.network(DEVON)).toBeUndefined();
    expect(r.isNetworked(DEVON)).toBe(false);
  });

  it("remembers people networked in earlier runs", () => {
    const r = run(power(5));
    r.loadNetworked(["devon"]);
    expect(r.isNetworked(DEVON)).toBe(true);
    expect(r.networkNeeds(DEVON)).toBeUndefined();
  });

  it("offers nothing in a Challenge, before social interaction starts or for other people", () => {
    const challenge = { ...power(5), challenge: {} as ScenarioRules["challenge"] };
    expect(run(challenge).networkNeeds(DEVON)).toBeUndefined();
    expect(run({ ...power(5), socialFrom: "tue" }).networkNeeds(DEVON)).toBeUndefined();
    expect(run(power(5)).networkNeeds("mira-at-desk")).toBeUndefined();
  });

  it("sets no record once auto play has been on", () => {
    const r = run(power(5));
    r.autoplayed = true;
    expect(r.network(DEVON)).toBeUndefined();
  });
});
