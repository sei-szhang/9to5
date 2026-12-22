import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadPackage, WorkWeekRun, type ScenarioFiles } from "../../src/workweek";

const DIR = "content/test/full-scenario-test/";
type Json = Record<string, unknown>;

interface SetupJson {
  coworkerPlacements: {
    id: string;
    days: { day: string; offer?: { type: string; ep?: number; promptId?: string } }[];
  }[];
}

/** Loads the Full Scenario Test after `edit` changed its setup. */
function load(edit: (setup: SetupJson) => void) {
  return loadPackage(
    (n) => {
      const doc = JSON.parse(readFileSync(DIR + n, "utf8")) as Json;
      if (n === "cfg/setup.json") edit(doc as unknown as SetupJson);
      return doc;
    },
    "full-scenario-test.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
}

/** Names `promptId` for `coworker`'s talk on `day`. */
function name(setup: SetupJson, coworker: string, day: string, promptId: string): void {
  const slot = setup.coworkerPlacements
    .find((c) => c.id === coworker)
    ?.days.find((d) => d.day === day);
  if (slot) slot.offer = { type: "conversation", ep: 1, promptId };
}

/** The scenario's files; throws with the problems when it does not load. */
function filesOf(edit: (setup: SetupJson) => void): ScenarioFiles {
  const r = load(edit);
  if (!r.scenario) throw new Error(JSON.stringify(r.problems));
  return r.scenario.files;
}

const messages = (edit: (setup: SetupJson) => void): string[] =>
  load(edit).problems.map((p) => p.message);

describe("A work talk that names its prompt (SCR-710)", () => {
  const files = filesOf((s) => {
    name(s, "devon-at-office", "thu", "handoff-choice");
  });

  it("asks that prompt on its day and never on another, whatever the seed", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const run = new WorkWeekRun(files, seed);
      run.advance(0, 600);
      expect(run.view("devon-at-office")?.prompt?.id).toBe("release-choice");
      run.answerPrompt("devon-at-office", "safe");
      run.advance(3, 600);
      expect(run.view("devon-at-office")?.prompt?.id).toBe("handoff-choice");
    }
  });

  it("is over once answered", () => {
    const run = new WorkWeekRun(files, 7);
    run.advance(3, 600);
    expect(run.answerPrompt("devon-at-office", "steady")).toBeDefined();
    expect(run.view("devon-at-office")?.prompt).toBeUndefined();
  });

  it("reports a prompt that does not fit", () => {
    expect(
      messages((s) => {
        name(s, "devon-at-office", "mon", "nope");
      }),
    ).toContain('Unknown work talk prompt "nope".');
    expect(
      messages((s) => {
        name(s, "devon-at-office", "mon", "sample-choice");
      }),
    ).toContain('Prompt "sample-choice" belongs to someone else.');
    expect(
      messages((s) => {
        name(s, "devon-at-office", "mon", "meeting-priorities");
      }),
    ).toContain('Prompt "meeting-priorities" is a meeting question.');
    expect(
      messages((s) => {
        name(s, "devon-at-office", "mon", "release-choice");
        name(s, "devon-at-office", "thu", "release-choice");
      }),
    ).toContain("Duplicate work talk prompt id.");
  });
});
