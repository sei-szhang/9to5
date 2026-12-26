import { describe, expect, it } from "vitest";
import { itemMarks, type WorkWeekRun, type WorldFiles } from "../../src/workweek";
import { checkWorld } from "../../src/workweek/check";
import { indexPlan } from "../../src/workweek/check/shared";
import { demoWorld } from "../helpers/demo-world";
import { Playtest } from "../helpers/playtest";
import { toppleAndCo } from "../helpers/topple-and-co";

/** Reasons to look around again: lines, pictures and things of one day, and what they teach. */
const week = () => new Playtest(toppleAndCo(), { seed: 7 });
const NOTE = { mon: "find-restroom", wed: "find-restroom-late", fri: "find-restroom-fri" };

describe("Rooms that change (SCR-1062)", () => {
  it("shows, marks and maps a picture on its own days only", () => {
    const g = week();
    const today = () =>
      Object.values(NOTE).filter((id) => itemMarks(g.run).has(id) && g.run.picture(id));
    const note = g.scene.readables.find((r) => r.id === NOTE.mon)!;
    g.discovery.discover(note.floorId, [note.roomId]);
    g.run.enterRoom(note.floorId, note.roomId);
    const mapped = () =>
      g
        .mapSources(note.floorId)
        .markers.filter((m) => m.id.startsWith("find-restroom"))
        .map((m) => m.id);
    expect(today()).toEqual([NOTE.mon]);
    expect(mapped()).toEqual([NOTE.mon]);
    expect(g.run.viewPicture(NOTE.fri)).toBeUndefined();
    g.skipTo(2, 600);
    expect(today()).toEqual([NOTE.wed]);
    expect(mapped()).toEqual([NOTE.wed]);
    g.skipTo(4, 600);
    expect(today()).toEqual([NOTE.fri]);
  });

  it("gives the renderer the days of its pictures and furnishings", () => {
    const g = week();
    const drawn = g.scene.decor.pictures!(g.scene.models!.get("f1-floor"));
    expect(drawn.find((p) => p.id === "lobby-count-tue")?.days).toEqual(["tue"]);
    expect(g.scene.decor.furnishings.find((f) => f.id === "f1-lobby-party")?.days).toEqual(["fri"]);
  });
});

describe("Overheard hints (SCR-1061)", () => {
  it("are said on their day, before the NPC's other lines", () => {
    const g = week();
    expect(g.run.greetingLine("nell-at-work")?.text).toContain("restroom mirror");
    g.skipTo(1, 600);
    expect(g.run.greetingLine("nell-at-work")?.text).not.toContain("restroom mirror");
    expect(g.run.greetingLine("felix-at-work")?.text).toContain("bill for buttons");
  });
});

describe("Knowledge that pays off (SCR-1063)", () => {
  const wednesday = (looked: boolean) => {
    const g = week();
    if (looked) g.run.viewPicture("lobby-photo");
    g.skipTo(2, 600);
    return g.run;
  };
  const answers = (run: WorkWeekRun) => run.view("nell-at-work")!.prompt!.choices.map((c) => c.id);

  it("adds an answer once the picture has been looked at", () => {
    expect(answers(wednesday(false))).toHaveLength(3);
    expect(wednesday(false).answerPrompt("nell-at-work", "noticed")).toBeUndefined();
    const run = wednesday(true);
    expect(answers(run)).toHaveLength(4);
    expect(run.answerPrompt("nell-at-work", "noticed")).toMatchObject({ percent: 95 });
  });

  it("is kept in a save point", () => {
    const run = wednesday(true);
    const saved = run.snapshot();
    const later = wednesday(false);
    later.restore(saved);
    expect(answers(later)).toContain("noticed");
  });
});

describe("Checks of day-bound content", () => {
  const problems = (change: (f: WorldFiles) => WorldFiles) => {
    const s = demoWorld();
    return checkWorld(change(s.files), indexPlan(s.plan)).map((p) => p.message);
  };

  it("names an insight without a readable picture, a pool without a spare line, a solid thing", () => {
    expect(problems((f) => f)).toEqual([]);
    const found = problems((f) => ({
      ...f,
      dialogueBank: {
        ...f.dialogueBank,
        linePools: f.dialogueBank.linePools.map((p) => ({
          ...p,
          lines: p.lines.map((l) => ({ ...l, days: ["mon"] as const })),
        })),
      },
      questionBank: {
        ...f.questionBank,
        reputation: f.questionBank.reputation.map((p) =>
          p.insight ? { ...p, insight: { ...p.insight, pictureId: "logo-lobby" } } : p,
        ),
      },
      furnishingLayout: {
        ...f.furnishingLayout,
        placements: f.furnishingLayout.placements.map((p) =>
          p.id === "lobby-plant" ? { ...p, days: ["mon"] as const } : p,
        ),
      },
    }));
    expect(found).toContain('Keep one line without "days" for the other days.');
    expect(found).toContain('The insight\'s picture "logo-lobby" is not a picture with a popup.');
    expect(found.some((m) => m.startsWith("Only a furnishing that is not solid"))).toBe(true);
  });
});
