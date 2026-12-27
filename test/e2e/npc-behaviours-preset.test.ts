import { describe, expect, it } from "vitest";
import { Playtest } from "../helpers/playtest";
import { testWorld } from "../helpers/test-world";
import { paying } from "../helpers/paying";

/** "Tutorial: NPC walking" (SCR-111): every walker kind right next to Alice's desk. */
describe("Tutorial: NPC walking", () => {
  const s = testWorld("tutorial-npc-walking");

  it("has Alice only and one idle, random, route and scheduled NPC", () => {
    expect(s.scenario?.id).toBe("alice");
    const walks = new Map(s.files.setup.npcPlacements.map((c) => [c.id, c.walk]));
    expect(walks.get("devon-at-office")).toBeUndefined();
    expect(walks.get("priya-wanders")?.where.type).toBe("random");
    expect(walks.get("theo-mail-round")?.where.type).toBe("route");
    expect(walks.get("lena-meetings")?.when.type).toBe("scheduled");
  });

  it("starts the walkers in or beside the west office and moves them within minutes", () => {
    const g = new Playtest(s);
    expect(g.roomId()).toBe("f1-office-west");
    for (const id of ["priya-wanders", "theo-mail-round", "lena-meetings"])
      expect(["f1-office-west", "f1-corridor"]).toContain(g.npc(id).roomId);
    const start = g.npc("lena-meetings").position;
    g.wait(3); // Lena's first walk is at 09:02
    expect(g.npc("lena-meetings").position).not.toEqual(start);
    expect(g.npc("devon-at-office").moving).toBe(false);
  });
});

/** Mira's second task needs Reputation 45 or less, on Tuesday (SCR-302). */
describe("Tutorial: Reputation, Mira's gated task", () => {
  const s = testWorld("tutorial-reputation");

  /** Takes the answer of Sam's work talk that lowers Reputation to 45 or less; true if one does. */
  function lower(seed: number): Playtest | undefined {
    for (let i = 0; i < 3; i += 1) {
      const g = new Playtest(paying(s), { seed });
      const choice = g.run.view("sam-in-kitchen")?.prompt?.choices[i];
      if (choice) g.run.answerPrompt("sam-in-kitchen", choice.id);
      if (g.run.reputation <= 45) return g;
    }
    return undefined;
  }

  it("says on Monday that the requirement is Tuesday's, and offers the task then", () => {
    const g = new Playtest(s, { seed: 1 });
    const before = g.run.view("mira-at-office");
    expect(before?.offer?.task.id).toBe("planning-check");
    expect(before?.gate).toMatchObject({ day: "Tuesday", max: 45, met: false });
    expect(before?.gateHint).toMatch(/^Tuesday's task offer .* 45 or less/);

    const low = lower(1);
    expect(low).toBeDefined();
    // Monday still has only the first task.
    expect(low?.run.view("mira-at-office")?.offer?.task.id).toBe("planning-check");
    low?.nextDay();
    const tue = low?.run.view("mira-at-office");
    expect(tue?.gate).toMatchObject({ day: "Today", met: true });
    expect(tue?.offer?.task.id).toBe("deliver-notebook");
    expect(low?.run.accept(tue?.offer?.id ?? "")).toBeDefined();
  });

  it("can lower Reputation on Tuesday and then get the task the same day", () => {
    let done = false;
    for (let seed = 1; seed <= 20 && !done; seed += 1) {
      for (let i = 0; i < 3 && !done; i += 1) {
        const g = new Playtest(s, { seed });
        g.nextDay();
        expect(g.run.view("mira-at-office")?.offer).toBeUndefined();
        const choice = g.run.view("sam-in-kitchen")?.prompt?.choices[i];
        g.run.answerPrompt("sam-in-kitchen", choice?.id ?? "");
        if (g.run.reputation > 45) continue;
        expect(g.run.view("mira-at-office")?.offer?.task.id).toBe("deliver-notebook");
        done = true;
      }
    }
    expect(done).toBe(true);
  });

  it("notifies the Reputation change with the work talk's EP", () => {
    const g = lower(1);
    expect(g?.notifications.map((n) => n.text)).toContainEqual(
      expect.stringMatching(/^Work talk done with .*Rewards: \+3 EP, Reputation -\d+\.$/),
    );
  });
});

describe("Tutorial: NPC greetings", () => {
  it("has two NPCs who greet, one of them on a round", () => {
    const s = testWorld("tutorial-npc-greetings");
    const greeters = s.files.setup.npcPlacements.filter((c) => c.greets);
    expect(greeters.map((c) => [c.id, c.walk?.where.type])).toEqual([
      ["devon-at-office", undefined],
      ["theo-mail-round", "route"],
    ]);
    const g = new Playtest(s);
    expect(g.walkToNpc("devon-at-office")).toBe(true);
    g.wait(1);
    expect(g.greetings.map((x) => x.id)).toContain("devon-at-office");
  });
});
