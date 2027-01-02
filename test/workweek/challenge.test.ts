import { describe, expect, it } from "vitest";
import { WorkWeekRun, type World } from "../../src/workweek";
import { testWorld } from "../helpers/test-world";

/** A run of the Challenge test world: start 50, 10 a miss, minimum 30. */
function start(seed = 1, world: World = testWorld("tutorial-challenge")) {
  const run = new WorkWeekRun(world.files, seed, new Map(), undefined, world.scenario, world.rooms);
  run.advance(0, 9 * 60);
  return run;
}

type Run = ReturnType<typeof start>;

/** Walks up to an NPC and presses Start. */
function take(run: Run, npc: string) {
  const offer = run.view(`${npc}-at-office`)?.offer;
  const a = offer && run.accept(offer.id);
  if (!a) throw new Error(`${npc} has nothing to start`);
  return a;
}

/** Answers the quiz of `npc`, right or wrong. */
function answer(run: Run, npc: string, right: boolean): void {
  const a = take(run, npc);
  // A game handed in empty is a miss.
  if (a.game) {
    run.submitGame(a.id, []);
    return;
  }
  const q = a.trivia?.questions[0];
  if (!q) throw new Error("no question");
  const wrong = q.choices.find((c) => c.id !== q.correctChoiceId)?.id ?? "";
  run.answer(a.id, q.id, right ? q.correctChoiceId : wrong);
}

const doorLocked = (run: Run): boolean => run.access.isLocked("f1-door-copy");

describe("Challenge scenarios (SCR-1630)", () => {
  it("hides the boss question until the others are answered, right or wrong", () => {
    const run = start();
    expect(run.view("mira-at-office")?.offer).toBeUndefined();
    answer(run, "devon", false);
    answer(run, "sam", false);
    expect(run.misses).toBe(2);
    expect(run.reputation).toBe(30);
    expect(run.view("mira-at-office")?.offer).toBeDefined();
  });

  it("pays PP for each right answer as it is given, and opens the door", () => {
    const run = start();
    answer(run, "devon", true);
    expect(run.pp).toBe(1);
    answer(run, "sam", false);
    expect(doorLocked(run)).toBe(true);
    expect(run.trophyReady("trophy")).toBe(false);
    answer(run, "mira", true);
    expect(run.pp).toBe(2);
    expect(run.won).toBe(false);
    expect(doorLocked(run)).toBe(false);
  });

  it("wins by the trophy once the path is done, right or wrong", () => {
    const run = start();
    answer(run, "devon", false);
    expect(run.takeTrophy("trophy")).toBe(false);
    answer(run, "sam", false);
    answer(run, "mira", true);
    expect(run.takeTrophy("trophy")).toBe(true);
    expect(run.won).toBe(true);
    expect(run.over).toBe(true);
  });

  it("lays out a path's collectible only once the path is done, and leaves it to be picked up", () => {
    const run = start();
    expect(run.collected("path-token")).toBe(true);
    expect(run.takeCollectible("path-token")).toBeUndefined();
    answer(run, "devon", true);
    answer(run, "sam", false);
    answer(run, "mira", true);
    expect(run.collected("path-token")).toBe(false);
    run.takeCollectible("path-token");
    run.takeTrophy("trophy");
    expect(run.collections()[0]?.slots[0]?.found).toBe(true);
  });

  it("keeps the only trophy, with none other to play on for", () => {
    const run = start();
    for (const who of ["devon", "sam", "mira"]) answer(run, who, true);
    expect(run.canLeaveTrophy("trophy")).toBe(false);
    expect(run.leaveTrophy("trophy")).toBe(false);
    expect(run.trophyReady("trophy")).toBe(true);
  });

  it("ends the run at the miss that takes the last life, keeping the PP", () => {
    const run = start();
    answer(run, "devon", true);
    answer(run, "sam", false);
    answer(run, "mira", false);
    expect(run.belowMinimum).toBe(false);
    const other = start();
    answer(other, "devon", false);
    answer(other, "sam", false);
    answer(other, "mira", false);
    expect(other.belowMinimum).toBe(true);
    expect(other.trophyReady("trophy")).toBe(false);
    expect(run.pp).toBe(1);
  });

  it("picks nothing when time runs out, and gives no help", () => {
    const run = start();
    expect(run.timeoutChoice("x", ["a", "b"])).toBeUndefined();
    const a = take(run, "devon");
    expect(run.help.ready).toBe(false);
    expect(run.helpTrivia(a.id)).toBeUndefined();
    expect(run.canAwardSocial("devon-at-office")).toBe(false);
  });

  it("draws and mixes anew each time the run is tried again", () => {
    const run = start();
    const monday = run.snapshot();
    const seen = new Set<string>();
    for (let i = 0; i < 12; i += 1) {
      const q = take(run, "devon").trivia?.questions[0];
      seen.add(`${q?.id ?? ""} ${q?.choices.map((c) => c.id).join("") ?? ""}`);
      run.restore(monday);
      expect(run.misses).toBe(0);
    }
    expect(seen.size).toBeGreaterThan(6);
    expect(new Set([...seen].map((s) => s.split(" ")[0])).size).toBeGreaterThan(1);
  });
});
