import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateBlueprint } from "../../src/plan";
import {
  accessNames,
  arrangeTasks,
  checkAccess,
  checkScenario,
  groupTasks,
  indexPlan,
  loadScenarioFiles,
  loadListOf,
  NO_FILTERS,
  readPackage,
  requireCycles,
  WorkWeekRun,
  type ScenarioFiles,
  type TaskDefinition,
} from "../../src/workweek";

const DIR = "test/fixtures/scenarios/chains/";
/** The fixture has no blueprint or GLBs of its own: they are the Full Scenario Test's. */
const SHARED = "content/test/full-scenario-test/";
const PACKAGE = "test-epics.scnr";
const readFile = (n: string): unknown =>
  JSON.parse(readFileSync((n.startsWith("bp/") ? SHARED : DIR) + n, "utf8"));
const pkg = readPackage(PACKAGE, readFile(PACKAGE), readFile).pkg!;
const FILES = loadScenarioFiles(readFile, loadListOf(pkg, pkg.variants[0]!)!).files!;
const PLAN = validateBlueprint(readFile("bp/blueprint.json")).plan!;
const START = { floorId: "f1-floor", spaceId: "f1-office-west" };
const STORAGE = "f1-door-storage";

function withTask(
  files: ScenarioFiles,
  id: string,
  change: Partial<TaskDefinition>,
): ScenarioFiles {
  const tasks = files.taskBank.tasks.map((t) => (t.id === id ? { ...t, ...change } : t));
  return { ...files, taskBank: { ...files.taskBank, tasks } };
}
const check = (f: ScenarioFiles): string[] =>
  checkAccess(f, PLAN, START).map((p) => `${p.id ?? ""}: ${p.message}`);
const refs = (f: ScenarioFiles): string[] =>
  checkScenario(f, indexPlan(PLAN)).map((p) => `${p.id ?? ""}: ${p.message}`);
const newRun = (): WorkWeekRun =>
  new WorkWeekRun(FILES, 7, new Map(), undefined, accessNames(PLAN));

/** Signs in (the coworker's quiz), then returns the run. */
function signIn(run: WorkWeekRun): WorkWeekRun {
  const offer = run.view("devon-at-office")!.offer!;
  const a = run.accept(offer.id)!;
  for (const q of a.trivia!.questions) run.answer(a.id, q.id, q.correctChoiceId);
  return run;
}
function parcel(run: WorkWeekRun): WorkWeekRun {
  run.accept("mon-parcel");
  run.pickUp("west-parcel");
  run.turnIn("mira-at-office");
  return run;
}

describe("task chains (SCR-240)", () => {
  it("cannot accept a task before the tasks it requires are finished", () => {
    const run = newRun();
    run.advance(0, 540);
    expect(run.canAccept("mon-parcel")).toBe(false);
    expect(run.accept("mon-parcel")).toBeUndefined();
    expect(run.missingRequirements(run.offers.get("mon-parcel")!.task)).toEqual(["Sign in"]);
    signIn(run);
    expect(run.canAccept("mon-parcel")).toBe(true);
    expect(run.canAccept("mon-stock")).toBe(false);
    parcel(run);
    expect(run.canAccept("mon-stock")).toBe(true);
  });

  it("says where to get the next task, also from a coworker who offers it", () => {
    const run = newRun();
    run.advance(0, 540);
    const task = (id: string): TaskDefinition => FILES.taskBank.tasks.find((t) => t.id === id)!;
    expect(run.whereToGet(task("setup-sign-in"))).toBe("Ask Devon Hale for it");
    expect(run.whereToGet(task("setup-stock"))).toBe("Accept it in your Inbox, at your computer");
    expect(run.whereToGet(task("sudoku-hard"))).toBe("It is not offered again this week");
    // A coworker who offers a chained task says what comes first instead of staying silent.
    const files = withTask(FILES, "setup-sign-in", { requires: ["setup-parcel"] });
    const waiting = new WorkWeekRun(files, 7);
    waiting.advance(0, 540);
    expect(waiting.chainHints("devon-at-office")).toEqual([
      '"Sign in" comes after "Collect your welcome parcel". Finish that first.',
    ]);
  });

  it("finds circles in requires", () => {
    const looped = withTask(FILES, "setup-sign-in", { requires: ["setup-stock"] });
    expect(requireCycles(looped.taskBank.tasks)).toEqual([
      ["setup-sign-in", "setup-stock", "setup-parcel"],
    ]);
    expect(refs(looped).join()).toContain("require each other in a circle");
    const self = withTask(FILES, "setup-sign-in", { requires: ["setup-sign-in"] });
    expect(requireCycles(self.taskBank.tasks)).toEqual([["setup-sign-in"]]);
    expect(refs(FILES)).toEqual([]);
  });

  it("reports unknown tasks and epics, and epics without tasks", () => {
    expect(refs(withTask(FILES, "setup-parcel", { requires: ["nope"] })).join()).toContain(
      'Requires unknown task "nope"',
    );
    expect(refs(withTask(FILES, "setup-parcel", { epicId: "nope" })).join()).toContain(
      'Unknown epic "nope"',
    );
    const empty = {
      ...FILES,
      taskBank: {
        ...FILES.taskBank,
        epics: [...FILES.taskBank.epics!, { id: "spare", name: "Spare", description: "None." }],
      },
    };
    expect(refs(empty)).toContain("spare: The epic has no tasks.");
  });

  it("reports a requirement that can only be finished after the last offer", () => {
    // Devon's sign-in is offered on Monday; a Monday errand may not wait for a Friday task.
    const late = withTask(FILES, "setup-parcel", { requires: ["sudoku-hard"] });
    expect(check(late).join()).toContain('Task "setup-parcel" can never be finished');
    expect(check(FILES)).toEqual([]);
  });

  it("follows chains and epic rewards in the softlock check", () => {
    // The sign-in that starts the chain sits behind the door only the chain's second task opens.
    const walled = {
      ...FILES,
      access: {
        ...FILES.access!,
        doors: [{ connectionId: STORAGE, state: "closed" as const, access: "locked" as const }],
      },
    };
    const inside = {
      ...walled,
      setup: {
        ...walled.setup,
        coworkerPlacements: walled.setup.coworkerPlacements.map((c) =>
          c.id === "devon-at-office" ? { ...c, spaceId: "f1-storage", at: [26.5, 12] as const } : c,
        ),
      },
    };
    expect(check(inside).join()).toContain(STORAGE);
    // Only the finished epic opens floor 2: putting the last task's coworker there blocks it.
    const upstairs = {
      ...FILES,
      setup: {
        ...FILES.setup,
        coworkerPlacements: FILES.setup.coworkerPlacements.map((c) =>
          c.id === "sam-in-storage" ? { ...c, floorId: "f2-floor", spaceId: "f2-hoteling" } : c,
        ),
      },
    };
    expect(check(upstairs).join()).toContain("f2-floor");
  });
});

describe("a missed unlock (SCR-330)", () => {
  it("lets the epic go on, and says what stays locked", () => {
    // Here the sign-in quiz opens the storage room, not the parcel.
    const tasks = FILES.taskBank.tasks.map((t) => {
      const { ep, ppMin, ppMax } = t.reward;
      const unlock = t.id === "setup-sign-in" ? { unlock: [STORAGE] } : {};
      return { ...t, reward: { ep, ppMin, ppMax, ...unlock } };
    });
    const files = { ...FILES, taskBank: { ...FILES.taskBank, tasks } };
    const play = (right: boolean): WorkWeekRun => {
      const run = new WorkWeekRun(files, 7, new Map(), undefined, accessNames(PLAN));
      run.advance(0, 540);
      const offer = run.view("devon-at-office")!.offer!;
      const a = run.accept(offer.id)!;
      for (const q of a.trivia!.questions) {
        const wrong = q.choices.find((c) => c.id !== q.correctChoiceId)!.id;
        run.answer(a.id, q.id, right ? q.correctChoiceId : wrong);
      }
      return run;
    };
    const missed = play(false);
    expect(missed.epics()[0]).toMatchObject({ done: 1, stillLocked: ["Supply storage 108"] });
    expect(missed.canAccept("mon-parcel")).toBe(true);
    expect(play(true).epics()[0]).toMatchObject({ done: 1, stillLocked: [] });
  });
});

describe("epics (SCR-241, SCR-242)", () => {
  const titles = (run: WorkWeekRun): [string, string][] =>
    run.epics()[0]!.tasks.map((t) => [t.task.id, t.state]);

  it("shows a started epic in chain order with its progress", () => {
    const run = newRun();
    run.advance(0, 540);
    expect(run.epics()).toEqual([]);
    signIn(run);
    expect(run.epics()[0]!.done).toBe(1);
    expect(titles(run)).toEqual([
      ["setup-sign-in", "done"],
      ["setup-parcel", "open"],
      ["setup-stock", "locked"],
    ]);
  });

  it("pays the epic reward and unlocks once, also after a restore", () => {
    const run = newRun();
    run.advance(0, 540);
    const done: string[] = [];
    run.onEpicCompleted((e) => done.push(e.id));
    parcel(signIn(run));
    expect(run.access.isLocked(STORAGE)).toBe(false);
    expect(run.access.isLocked("f2-floor")).toBe(true);
    run.accept("mon-stock");
    const saved = run.snapshot();
    expect(run.confirmTalk("mon-stock")).toBe(true);
    expect(done).toEqual(["first-day"]);
    expect(run.access.isLocked("f2-floor")).toBe(false);
    expect(run.earnings.filter((e) => e.source === "epic:first-day")).toMatchObject([
      { ep: 5, pp: 10 },
    ]);
    // Going back to the checkpoint locks floor 2 again, and finishing pays again only once.
    run.restore(saved);
    expect(run.access.isLocked("f2-floor")).toBe(true);
    expect(run.epics()[0]!.done).toBe(2);
    run.confirmTalk("mon-stock");
    run.restore(run.snapshot());
    expect(run.earnings.filter((e) => e.source === "epic:first-day")).toHaveLength(1);
  });

  it("nests accepted and upcoming tasks under the epic, and keeps filters", () => {
    const run = newRun();
    run.advance(0, 540);
    signIn(run);
    run.accept("mon-parcel");
    const all = [...run.attempts.values()];
    const groups = (status: "all" | "open" | "completed") => {
      const f = { ...NO_FILTERS, status };
      return groupTasks(all, arrangeTasks(all, f, "due"), run.epics(), f).map((g) =>
        g.kind === "task"
          ? g.attempt.id
          : [
              g.view.epic.id,
              g.attempts.map((a) => a.offer.task.id),
              g.upcoming.map((t) => t.task.id),
            ],
      );
    };
    expect(groups("open")).toEqual([["first-day", ["setup-parcel"], ["setup-stock"]]]);
    expect(groups("completed")).toEqual([["first-day", ["setup-sign-in"], []]]);
    expect(groups("all")).toEqual([
      ["first-day", ["setup-sign-in", "setup-parcel"], ["setup-stock"]],
    ]);
  });
});
