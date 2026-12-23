import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateBlueprint } from "../../src/plan";
import {
  accessNames,
  checkAccess,
  checkReferences,
  loadScenarioFiles,
  loadListOf,
  readPackage,
  WorkWeekRun,
  type AccessConfig,
  type DoorAccess,
  type FloorAccess,
  type ScenarioFiles,
  type Unlocked,
} from "../../src/workweek";

const DIR = "test/fixtures/scenarios/access/";
/** The fixture has no blueprint or GLBs of its own: they are the Full Scenario Test's. */
const SHARED = "content/test/full-scenario-test/";
const PACKAGE = "test-access.scnr";
const readFile = (n: string): unknown =>
  JSON.parse(readFileSync((n.startsWith("bp/") ? SHARED : DIR) + n, "utf8"));
const pkg = readPackage(PACKAGE, readFile(PACKAGE), readFile).pkg!;
const FILES = loadScenarioFiles(readFile, loadListOf(pkg, pkg.variants[0]!)!).files!;
const PLAN = validateBlueprint(readFile("bp/blueprint.json")).plan!;
const START = { floorId: "f1-floor", spaceId: "f1-office-west" };
const EAST = "f1-door-office-east";
const STORAGE = "f1-door-storage";

/** The preset with other locks. */
function withAccess(
  doors: readonly DoorAccess[],
  floors: readonly FloorAccess[] = [],
): ScenarioFiles {
  const access: AccessConfig = { ...FILES.access!, doors, floors };
  return { ...FILES, access };
}
const locked = (connectionId: string, unlocksAt?: DoorAccess["unlocksAt"]): DoorAccess => ({
  connectionId,
  state: "closed",
  access: "locked",
  ...(unlocksAt ? { unlocksAt } : {}),
});
/** The preset where task `taskId` (and no other) unlocks `ids`. */
function rewarding(files: ScenarioFiles, taskId: string, ids: readonly string[]): ScenarioFiles {
  const tasks = files.taskBank.tasks.map((t) => {
    const { ep, ppMin, ppMax } = t.reward;
    const unlock = t.id === taskId ? { unlock: ids } : {};
    return { ...t, reward: { ep, ppMin, ppMax, ...unlock } };
  });
  return { ...files, taskBank: { ...files.taskBank, tasks } };
}
const check = (f: ScenarioFiles): string[] =>
  checkAccess(f, PLAN, START).map(
    (p) => `${p.severity ?? "error"} ${p.file} ${p.id ?? ""}: ${p.message}`,
  );
const newRun = (files = FILES): WorkWeekRun =>
  new WorkWeekRun(files, 7, new Map(), undefined, accessNames(PLAN));

describe("access state of a run (SCR-201, SCR-202)", () => {
  it("says what is locked, until when, and whether a task can open it", () => {
    const { access } = newRun();
    expect(access.message(EAST)).toBe("East office 102 is locked until Mon 9:20 AM.");
    expect(access.message(STORAGE)).toBe("Supply storage 108 is locked. A task can unlock it.");
    expect(access.message("f2-floor")).toBe("Floor 2 is locked. A task can unlock it.");
    expect(access.message("f3-floor")).toBe("Floor 3 is locked until Tue 9:00 AM.");
    expect(access.message("f1-door-conference")).toBeUndefined();
    expect([...access.openAtStart()]).toEqual(["f1-door-conference"]);
  });

  it("unlocks at the exact minute, once, for the rest of the run", () => {
    const run = newRun();
    const seen: Unlocked[] = [];
    run.onUnlocked((u) => seen.push(u));
    run.advance(0, 559);
    expect(run.access.isLocked(EAST)).toBe(true);
    run.advance(0, 560);
    expect(run.access.isLocked(EAST)).toBe(false);
    run.advance(0, 700);
    expect(seen).toEqual([{ ids: [EAST], names: ["East office 102"], by: "time" }]);
    run.advance(1, 540);
    expect(run.access.isLocked(EAST)).toBe(false);
    expect(run.access.isLocked("f3-floor")).toBe(false);
    expect(run.access.status("f3-floor")).toBe("unlocked");
  });

  it("unlocks as a task reward for a right result only, not a wrong or abandoned one", () => {
    const run = newRun();
    const seen: Unlocked[] = [];
    run.onUnlocked((u) => seen.push(u));
    run.advance(0, 540);
    const quiz = run.accept("mon-trivia")!;
    expect(run.access.isLocked("f2-floor")).toBe(true);
    const q = quiz.trivia!.questions[0]!;
    run.answer(quiz.id, q.id, q.correctChoiceId);
    expect(run.access.isLocked("f2-floor")).toBe(false);
    expect(seen).toEqual([{ ids: ["f2-floor"], names: ["Floor 2"], by: "task" }]);

    // A wrong answer finishes the task and pays its EP, but the floor stays locked (SCR-330).
    const wrong = newRun();
    wrong.onUnlocked((u) => seen.push(u));
    wrong.advance(0, 540);
    wrong.accept("mon-trivia");
    wrong.answer("mon-trivia", q.id, q.choices.find((c) => c.id !== q.correctChoiceId)!.id);
    expect(wrong.attempts.get("mon-trivia")?.status).toBe("completed");
    expect(wrong.access.isLocked("f2-floor")).toBe(true);
    expect(seen).toHaveLength(1);

    const other = newRun();
    other.advance(0, 540);
    other.accept("mon-trivia");
    other.abandon("mon-trivia");
    expect(other.access.isLocked("f2-floor")).toBe(true);
  });

  it("unlocks with the answer that pays off in a talk, and says so (SCR-331)", () => {
    const talk = (choice: number): ReturnType<WorkWeekRun["answerPrompt"]> => {
      const run = newRun();
      run.advance(0, 540);
      const prompt = run.view("sam-in-kitchen")!.prompt!;
      const reply = run.answerPrompt("sam-in-kitchen", prompt.choices[choice]!.id);
      expect(run.access.isLocked("f1-door-copy")).toBe(choice !== 1);
      return reply;
    };
    expect(talk(1)).toMatchObject({ won: true, access: "Unlocks the door to Copy room 110." });
    expect(talk(2)?.access).toBeUndefined();
  });

  it("words the result of one or more locks", () => {
    const { access } = newRun();
    const ids = [STORAGE, "f2-floor", "f1-door-mail"];
    expect(access.resultText(ids, true)).toBe(
      "Unlocks the door to Supply storage 108 and Floor 2.",
    );
    expect(access.resultText(ids, false)).toBe(
      "The door to Supply storage 108 and Floor 2 stay locked.",
    );
    access.unlock(["f2-floor"]);
    expect(access.resultText(ids, false)).toBe("The door to Supply storage 108 stays locked.");
    expect(access.resultText(["f1-door-mail"], true)).toBeUndefined();
  });

  it("names a reward's unlocks only where the variant has the lock", () => {
    const { access } = newRun();
    expect(access.rewardNames(["f2-floor", "f1-door-mail"])).toEqual(["Floor 2"]);
    expect(access.rewardNames(undefined)).toEqual([]);
  });

  it("keeps unlocks in a run snapshot and goes back to exactly those", () => {
    const run = newRun();
    run.advance(0, 540);
    const start = run.snapshot();
    const quiz = run.accept("mon-trivia")!;
    const q = quiz.trivia!.questions[0]!;
    run.answer(quiz.id, q.id, q.correctChoiceId);
    run.advance(1, 540);
    const saved = structuredClone(run.snapshot());

    const again = newRun();
    again.restore(saved);
    for (const id of ["f2-floor", "f3-floor", EAST]) expect(again.access.isLocked(id)).toBe(false);
    expect(again.access.isLocked(STORAGE)).toBe(true);
    again.restore(start);
    expect(again.access.isLocked("f2-floor")).toBe(true);

    // A save from before access existed: only the time unlocks up to its clock are open.
    const { unlocked: _, ...old } = saved;
    again.restore(old);
    expect(again.access.isLocked("f2-floor")).toBe(true);
    expect(again.access.isLocked("f3-floor")).toBe(false);
  });
});

describe("Access element checks (SCR-201)", () => {
  it("accepts the preset, and a variant without an access file", () => {
    expect(check(FILES)).toEqual([]);
    expect(check({ ...FILES, access: undefined })).toEqual([]);
    const glb = (p: string): Uint8Array => new Uint8Array(readFileSync(SHARED + p));
    expect(checkReferences(PACKAGE, readFile, glb)).toEqual([]);
  });

  it.each<[string, readonly DoorAccess[], readonly FloorAccess[], RegExp]>([
    ["unknown door", [locked("f1-door-gone")], [], /Unknown door "f1-door-gone"/],
    ["unknown floor", [], [{ floorId: "f9-floor", accessible: false }], /Unknown floor "f9-floor"/],
    ["opening", [locked("f2-opening-open-work")], [], /no door to open or lock/],
    ["elevator door", [locked("f1-door-lift")], [], /make the floor inaccessible instead/],
    ["open and locked", [{ ...locked(STORAGE), state: "open" }], [], /must be closed/],
    ["listed twice", [locked(STORAGE), locked(STORAGE)], [], /more than once/],
    [
      "time on an unlocked door",
      [{ ...locked(STORAGE, { day: "mon", at: "10:00" }), access: "unlocked" }],
      [],
      /Only something locked/,
    ],
    ["after hours", [locked(STORAGE, { day: "mon", at: "17:00" })], [], /outside the workday/],
  ])("reports: %s", (_name, doors, floors, message) => {
    expect(check(withAccess(doors, floors)).join("\n")).toMatch(message);
  });

  it("reports a reward that unlocks something the blueprint does not have", () => {
    expect(check(rewarding(FILES, "fetch-parcel", ["f1-door-gone"])).join("\n")).toMatch(
      /lib\/task-bank.json fetch-parcel: The reward unlocks "f1-door-gone"/,
    );
  });
});

describe("softlock check (SCR-203, SCR-332)", () => {
  it("lets a task that is accepted open the start room's door (SCR-1010)", () => {
    const door = "f1-door-office-west";
    // No mail, so only the coworkers offer their tasks.
    const days = FILES.playerSchedule.days.map((d) => ({ ...d, emails: [] }));
    const noMail = { ...FILES, playerSchedule: { ...FILES.playerSchedule, days } };
    const waits = (taskId: string): string[] => {
      const access = withAccess([{ ...locked(door), unlocksOnAccept: taskId }]).access;
      return check(rewarding({ ...noMail, access }, "", []));
    };
    // Mira offers it behind the door: nobody can ask her.
    expect(waits("planning-check").join("\n")).toMatch(/^error .*can never leave it/);
    // Devon sits in the start room, so their errand can always be accepted.
    expect(waits("fetch-parcel")).toEqual([]);
    expect(waits("gone").join("\n")).toMatch(/unknown task "gone"/);
    const open = { ...locked(STORAGE), access: "unlocked" as const, unlocksOnAccept: "x" };
    expect(check(withAccess([open])).join("\n")).toMatch(/Only something locked/);
  });

  it("allows a lock that never opens while nothing the week needs is behind it", () => {
    expect(check(rewarding(withAccess([locked("f1-door-copy")]), "", []))).toEqual([]);
  });

  it("finds a start room the player can never leave", () => {
    const shut = check(rewarding(withAccess([locked("f1-door-office-west")]), "", []));
    expect(shut).toHaveLength(1);
    expect(shut[0]).toMatch(/starts in "f1-office-west" and can never leave it/);
    expect(shut[0]).toMatch(/^error /);
    // The quiz can be done at the desk, but a wrong answer would trap the player.
    const quiz = (at?: DoorAccess["unlocksAt"]): string[] =>
      check(
        rewarding(withAccess([locked("f1-door-office-west", at)]), "planning-check", [
          "f1-door-office-west",
        ]),
      );
    expect(quiz()).toHaveLength(1);
    expect(quiz()[0]).toMatch(/^error .*stuck there if they miss a reward/);
    expect(quiz({ day: "mon", at: "10:00" })).toEqual([]);
  });

  it("finds a closed start floor", () => {
    const f = withAccess([], [{ floorId: "f1-floor", accessible: false }]);
    expect(check(f).join("\n")).toMatch(/starts on this floor/);
  });

  it("finds a meeting room that opens too late, and accepts one that opens in time", () => {
    const at = (day: "wed" | "thu", t: string): string[] =>
      check(rewarding(withAccess([locked("f1-door-conference", { day, at: t })]), "", [])).filter(
        (m) => m.includes("meeting room"),
      );
    // The meetings are on Wednesday at 14:00 and 15:00 and can be joined for 15 minutes.
    expect(at("wed", "14:14")).toEqual([]);
    expect(at("wed", "14:15")).toHaveLength(1);
    // Only a warning: a closed meeting may be meant.
    expect(at("wed", "14:15")[0]).toMatch(/^warning /);
    expect(at("wed", "14:15")[0]).toMatch(
      /wed-planning: The meeting room cannot be reached in time/,
    );
    expect(at("thu", "09:00")).toHaveLength(2);
  });

  it("counts a meeting's own tasks, and wants the entrance the player is put at", () => {
    const f = rewarding(withAccess([locked("f1-door-team-room")]), "meeting-purpose", [
      "f1-door-team-room",
    ]);
    // The meeting is on Wednesday afternoon, too late for Mira's Monday quiz but not for Thursday's.
    const mira = check(f).filter((m) => m.includes("mira-at-office"));
    expect(mira.some((m) => m.includes("mira-at-office/mon"))).toBe(true);
    expect(mira.some((m) => m.includes("mira-at-office/thu"))).toBe(false);
  });

  it("finds a pickup and a coworker that are only reachable through a lock", () => {
    const kitchen = check(rewarding(withAccess([locked("f1-door-kitchen")]), "", [])).join("\n");
    expect(kitchen).toMatch(/The pickup of task "deliver-notebook" cannot be reached/);
    expect(kitchen).toMatch(/sam-in-kitchen: The coworker cannot be reached/);
    expect(kitchen).toMatch(/the lock on Break room 105 \(f1-door-kitchen\) never opens/);
  });

  it("finds an unlock task whose coworker is behind the same lock", () => {
    const team = "f1-door-team-room";
    // The parcel goes to Mira in the team room, and finishing it would open her own door.
    const own = check(rewarding(withAccess([locked(team)]), "fetch-parcel", [team]));
    expect(own.join("\n")).toMatch(/The recipient of task "fetch-parcel" cannot be reached/);
    // Devon can be reached, so checking in with him may open it.
    const other = check(rewarding(withAccess([locked(team)]), "meet-devon", [team]));
    expect(other).toEqual([]);
  });

  it("counts the answers of talks as a way to unlock", () => {
    // Sam's talk is in the kitchen on Monday; Mira's storage errand would need the copy room.
    const files = withAccess([locked("f1-door-team-room")]);
    const prompts = (unlock: string): ScenarioFiles => ({
      ...rewarding(files, "", []),
      dialogueBank: {
        ...files.dialogueBank,
        prompts: files.dialogueBank.prompts.map((p) => ({
          ...p,
          choices: p.choices.map((c) => ({ ...c, reward: { ...c.reward, unlock: [unlock] } })),
        })),
      },
    });
    expect(check(prompts("f1-door-copy")).length).toBeGreaterThan(0);
    expect(check(prompts("f1-door-team-room"))).toEqual([]);
    expect(check(prompts("f1-door-gone")).join("\n")).toMatch(/lib\/dialogue-bank.json/);
  });

  it("finds two locks that each wait for the other", () => {
    const team = "f1-door-team-room";
    const kitchen = "f1-door-kitchen";
    const files = withAccess([locked(team), locked(kitchen)]);
    const tasks = files.taskBank.tasks.map((t) => {
      const { ep, ppMin, ppMax } = t.reward;
      // The parcel ends in the team room; the notebook starts in the kitchen.
      const unlock: Record<string, string[]> = {
        "fetch-parcel": [kitchen],
        "deliver-notebook": [team],
      };
      const ids = unlock[t.id];
      return { ...t, reward: { ep, ppMin, ppMax, ...(ids ? { unlock: ids } : {}) } };
    });
    const found = check({ ...files, taskBank: { ...files.taskBank, tasks } }).join("\n");
    expect(found).toMatch(/fetch-parcel/);
    expect(found).toMatch(/deliver-notebook/);
  });

  it("lets stairs pass a closed floor only by elevator", () => {
    const files = withAccess([], [{ floorId: "f2-floor", accessible: false }]);
    const upstairs: ScenarioFiles = {
      ...rewarding(files, "", []),
      setup: {
        ...files.setup,
        roomBindings: files.setup.roomBindings.map((r) => ({
          ...r,
          floorId: "f3-floor",
          spaceId: "f3-lounge",
          entranceConnectionId: "f3-door-lounge",
        })),
      },
    };
    expect(check(upstairs)).toEqual([]);
    const stairsOnly = {
      ...PLAN,
      connectors: PLAN.connectors.filter((c) => c.kind === "stairs"),
    };
    const found = checkAccess(upstairs, stairsOnly, START);
    expect(found.map((p) => p.id)).toEqual(["wed-planning", "wed-check-in"]);
  });
});
