import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { answerSocial, ToppleAndCoBot, toppleAndCo } from "../helpers/topple-and-co";
import { REPUTATION_MARKS, SOCIAL_MARKS, type WorkWeekRun } from "../../src/workweek";
import { worldSounds } from "../../src/game/sound/plan";
import { Playtest } from "../helpers/playtest";

const ALL_DAYS = [true, true, true, true, true];
const CHARACTERS = ["juno", "milo", "amara", "kit"];
const FIVE_PM = 17 * 60;

describe("Topple & Co., played from Monday to Friday", () => {
  it("can be passed with the main tasks and a few chats", () => {
    const bot = new ToppleAndCoBot({ chats: true });
    expect(bot.week()).toEqual(ALL_DAYS);
    expect(bot.trouble).toEqual([]);
    expect(Math.max(...bot.finished)).toBeLessThan(FIVE_PM);
    // Without a path: the lines everyone gets, and one for each capital the chats raised high.
    expect(bot.g.run.ending()?.title).toBe("An honest penguin");
    expect(bot.g.run.ending()?.lines).toHaveLength(3);
  });

  it("fits every task, path and extra in the week, for all its points", () => {
    const bot = new ToppleAndCoBot({ paths: ["make", "dream", "sell"], extras: true });
    expect(bot.week()).toEqual(ALL_DAYS);
    expect(bot.trouble).toEqual([]);
    expect(Math.max(...bot.finished)).toBeLessThan(FIVE_PM);
    expect([bot.g.run.ep - bot.g.run.discoveryEp, bot.g.run.pp]).toEqual([251, 483]);
    expect(bot.g.run.ending()?.lines).toHaveLength(5);
  });

  it("never gets stuck when every task that opens a door goes wrong", () => {
    const bot = new ToppleAndCoBot({
      chats: true,
      paths: ["dream", "sell"],
      wrong: ["test-bench", "dream-2", "sell-2"],
    });
    expect(bot.week()).toEqual(ALL_DAYS);
    expect(bot.trouble).toEqual([]);
  });

  it("lets each answer in the decision pick its own headline", () => {
    const titles = ([0, 1, 2] as const).map((answer) => {
      const bot = new ToppleAndCoBot({ answer });
      bot.week();
      return bot.g.run.ending()?.title;
    });
    expect(titles).toEqual([
      "The penguin who gets up",
      "Some assembly, and one button, required",
      "An honest penguin",
    ]);
  });
});

describe("Topple & Co.'s objectives", () => {
  it("stops a week that did nothing on Monday", () => {
    const g = new Playtest(toppleAndCo());
    g.endDay();
    expect(g.run.dayReport(0)?.passed).toBe(false);
  });

  it.each(CHARACTERS)(
    "lets %s build Vibe and Skill by reading what Hosts and Experts ask",
    (character) => {
      const gained = { vibe: 0, skill: 0 };
      for (let seed = 1; seed <= 4; seed += 1) {
        const g = new Playtest(toppleAndCo(character), { seed });
        g.skipTo(1, 9 * 60);
        const { run } = g;
        const { vibe, skill } = run.social;
        for (const person of ["nell", "bea", "rosa", "otto", "hana", "felix"])
          answerSocial(run, `${person}-at-work`);
        gained.vibe += run.social.vibe - vibe;
        gained.skill += run.social.skill - skill;
      }
      // One question each moves both; favors are the sure rest of the way (favors.test.ts).
      expect(gained.vibe).toBeGreaterThan(0);
      expect(gained.skill).toBeGreaterThan(0);
    },
  );
});

describe("Topple & Co.'s social questions", () => {
  const files = toppleAndCo().files;
  const questions = files.questionBank.social;

  it("are three per NPC, each with one good, one okay and one poor answer and a reply", () => {
    for (const { id } of files.peopleBank.people)
      expect(
        questions.filter((q) => q.personId === id),
        id,
      ).toHaveLength(3);
    for (const q of questions) {
      expect(q.answers.map((a) => a.result).sort(), q.id).toEqual(["good", "okay", "poor"]);
      expect(
        q.answers.every((a) => a.reply),
        q.id,
      ).toBe(true);
    }
  });

  it("pay for reading: always pressing the same button lands on their color less", () => {
    /** What landed in the color of the person asked, over every question. */
    const total = (choose: (run: WorkWeekRun, id: string) => void): number => {
      let own = 0;
      for (let seed = 1; seed <= 4; seed += 1) {
        const g = new Playtest(toppleAndCo(), { seed });
        g.skipTo(1, 9 * 60);
        const { run } = g;
        for (const c of files.setup.npcPlacements)
          for (let talk = 0; talk < 3; talk += 1) choose(run, c.id);
        for (const a of run.socialAwards)
          for (const color of run.socialColors(a.npcId)) own += a.scores[color];
      }
      return own;
    };
    const reading = total((run, id) => {
      answerSocial(run, id);
    });
    for (const button of [0, 1, 2])
      expect(total((run, id) => void run.testSocial(id, button))).toBeLessThan(reading * 0.8);
  });
});

describe("Topple & Co.'s first day (SCR-2420)", () => {
  it("has no social questions or chat scores until Tuesday, in the first scenario", () => {
    const g = new Playtest(toppleAndCo());
    expect(g.run.socialQuestion("nell-at-work")).toBeUndefined();
    expect(g.run.canAwardSocial("nell-at-work")).toBe(false);
    g.skipTo(1, 9 * 60);
    expect(g.run.socialQuestion("nell-at-work")).toBeDefined();
    expect(g.run.canAwardSocial("nell-at-work")).toBe(true);
  });
});

describe("Topple & Co.'s locks", () => {
  it("keeps a new player at the desk until they accept Nell's errand, on each new Monday", () => {
    const g = new Playtest(toppleAndCo());
    const door = "f1-door-desk";
    expect(g.walkToRoom("f1-floor", "f1-corridor-north")).toBe(false);
    expect(g.notices.at(-1)).toContain("Check your computer and accept “Say Hello to Nell”");
    expect(g.run.access.awaitsMail()).toBe(true);
    const morning = g.run.snapshot();
    expect(g.walkToComputer()).toBe(true);
    g.useComputer();
    g.accept("mon-hello-nell");
    expect(g.run.access.isLocked(door)).toBe(false);
    expect(g.run.access.awaitsMail()).toBe(false);
    expect(g.walkToRoom("f1-floor", "f1-corridor-north")).toBe(true);
    // Trying Monday again brings the lock back.
    g.run.restore(morning);
    expect(g.run.access.isLocked(door)).toBe(true);
  });

  it("open by themselves in time for the day that needs them", () => {
    const g = new Playtest(toppleAndCo());
    const locked = (id: string): boolean => g.run.access.isLocked(id);
    const plan = [
      [1, 9, "f1-door-workshop"],
      [1, 12, "f1-door-stockroom"],
      [2, 9, "f2-floor"],
      [3, 9, "f2-door-print"],
      [3, 9, "f2-door-playroom"],
      [3, 12.5, "f3-floor"],
      [4, 9, "f3-door-showroom"],
      [4, 15, "f3-door-terrace"],
    ] as const;
    for (const [, , id] of plan) expect(locked(id)).toBe(true);
    for (const [day, hour, id] of plan) {
      g.skipTo(day, hour * 60);
      expect(locked(id)).toBe(false);
    }
  });
});

describe("Topple & Co.'s music (SCR-930)", () => {
  it("plays its own theme on every floor", () => {
    const world = toppleAndCo();
    const plan = worldSounds(world);
    for (const floor of ["f1-floor", "f2-floor", "f3-floor"])
      expect(plan?.musicOf(floor)).toBe("wind-up-waltz");
    expect(plan?.clips.get("wind-up-waltz")).toBeDefined();
    expect(world.files.audioBank?.clips[0]?.credit).toBe("Gemini");
  });
});

describe("Topple & Co.'s people (SCR-920)", () => {
  it("all dress differently, the four characters too", () => {
    const people = toppleAndCo().files.peopleBank.people.map((p) => p.person);
    const characters = (
      JSON.parse(readFileSync("content/story/topple-and-co/cfg/characters.json", "utf8")) as {
        characters: { person: (typeof people)[number] }[];
      }
    ).characters.map((a) => a.person);
    const outfits = [...people, ...characters].map((p) => {
      expect(p?.top).toBeDefined();
      return [p?.top, p?.clothingColor, p?.bottom].join(" ");
    });
    expect(new Set(outfits).size).toBe(outfits.length);
  });
});

describe("Topple & Co.'s thoughts (SCR-920)", () => {
  it("has a line of its own for every mark, and each character takes a break in their own words", () => {
    const breaks = CHARACTERS.map((character) => {
      const { run } = new Playtest(toppleAndCo(character));
      const heard: string[] = [];
      run.onThought((t) => heard.push(t));
      for (const mark of REPUTATION_MARKS) run.think({ topic: "reputation", mark });
      for (const topic of ["skill", "vibe", "power", "rules"] as const)
        for (const mark of SOCIAL_MARKS) run.think({ topic, mark });
      expect(heard).toHaveLength(REPUTATION_MARKS.length + 4 * SOCIAL_MARKS.length);
      expect(heard.join(" ")).not.toMatch(/[{}]/);
      run.think("break");
      return heard.at(-1);
    });
    expect(new Set(breaks).size).toBe(CHARACTERS.length);
  });
});

describe("Topple & Co.'s rooms (SCR-1060)", () => {
  it("all have a reason to visit: somebody, something a task needs, or a task's destination", () => {
    const { setup, furnishingLayout } = toppleAndCo().files;
    const plan = JSON.parse(
      readFileSync("content/story/topple-and-co/bp/blueprint.json", "utf8"),
    ) as { floors: { spaces: { id: string; type: string }[] }[] };
    const used = new Set(setup.objectBindings.map((b) => b.placementId));
    const reasons = new Set([
      ...setup.npcPlacements.map((c) => c.spaceId),
      ...setup.roomBindings.map((b) => b.spaceId),
      ...furnishingLayout.placements
        .filter((p) => used.has(p.id) || p.canStart)
        .map((p) => p.spaceId),
    ]);
    const passages = ["corridor", "stair", "elevator"];
    const rooms = plan.floors.flatMap((f) => f.spaces).filter((s) => !passages.includes(s.type));
    expect(rooms.map((r) => r.id).filter((id) => !reasons.has(id))).toEqual([]);
  });
});

describe("Topple & Co.'s object games (SCR-1064)", () => {
  it("offers each minigame once, within reach, harder as the week goes on, for a small EP", () => {
    const { setup, taskBank } = toppleAndCo().files;
    const objects = setup.objectTasks ?? [];
    const games = objects.map((o) => o.activity.gameType);
    expect(new Set(games).size).toBe(games.length);
    const level = ["easy", "medium", "hard"];
    // Favors pay no EP (SCR-2250).
    const least = Math.min(...taskBank.tasks.flatMap((t) => t.reward.ep || []));
    for (const o of objects) {
      const g = new Playtest(toppleAndCo(), { seed: 7 });
      g.skipTo(4, 13 * 60);
      const spot = g.scene.pickups.find((p) => p.id === o.placementId)!;
      expect(g.run.objectOffer(o.placementId), o.name).toMatchObject({ fresh: true });
      const steps = o.days.map((d) => level.indexOf(d.difficulty));
      expect(
        [...steps].sort((a, b) => a - b),
        o.name,
      ).toEqual(steps);
      for (const d of o.days) expect(d.ep, o.name).toBeLessThanOrEqual(least);
      expect(g.walkTo(spot.floorId, spot.approach), o.name).toBe(true);
    }
  });
});

describe("Topple & Co.'s pocket toys (SCR-1065)", () => {
  const toys = (run: WorkWeekRun) =>
    run
      .collections()
      .find((c) => c.id === "pocket-toys")!
      .slots.map((s) => s.item);

  it("can all be reached by the end of the week", () => {
    const g = new Playtest(toppleAndCo(), { seed: 7 });
    // The terrace, where the last one waits, opens for the party.
    g.skipTo(4, 15 * 60 + 5);
    for (const toy of toys(g.run))
      expect(g.takeCollectible(toy.id), toy.name).toMatchObject({ first: true });
  });

  it("add a line to the ending once all of them have been found, in this run or before", () => {
    const line = "All eight pocket toys are back.";
    for (const missing of [0, 1]) {
      const bot = new ToppleAndCoBot({ chats: true });
      bot.g.run.loadRecord(
        toys(bot.g.run)
          .slice(missing)
          .map((t) => t.id),
      );
      expect(bot.week()).toEqual(ALL_DAYS);
      expect(bot.g.run.ending()?.lines.some((l) => l.startsWith(line))).toBe(missing === 0);
    }
  });
});
