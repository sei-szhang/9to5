import { describe, expect, it } from "vitest";
import { answerSocial, LaunchWeekBot, launchWeek } from "../helpers/launch-week";
import type { WorkWeekRun } from "../../src/workweek";
import { Playtest } from "../helpers/playtest";

const ALL_DAYS = [true, true, true, true, true];
const AVATARS = ["juno", "milo", "amara", "kit"];
const FIVE_PM = 17 * 60;

describe("Launch Week, played from Monday to Friday", () => {
  it("can be passed with the main tasks and a few chats", () => {
    const bot = new LaunchWeekBot({ chats: true });
    expect(bot.week()).toEqual(ALL_DAYS);
    expect(bot.trouble).toEqual([]);
    expect(Math.max(...bot.finished)).toBeLessThan(FIVE_PM);
    // Without a path the ending has only the lines everyone gets.
    expect(bot.g.run.ending()?.title).toBe("An honest penguin");
    expect(bot.g.run.ending()?.lines).toHaveLength(2);
  });

  it("fits every task, path and extra in the week, for all its points", () => {
    const bot = new LaunchWeekBot({ paths: ["make", "dream", "sell"], extras: true });
    expect(bot.week()).toEqual(ALL_DAYS);
    expect(bot.trouble).toEqual([]);
    expect(Math.max(...bot.finished)).toBeLessThan(FIVE_PM);
    expect([bot.g.run.ep, bot.g.run.pp]).toEqual([218, 427]);
    expect(bot.g.run.ending()?.lines).toHaveLength(5);
  });

  it("never gets stuck when every task that opens a door goes wrong", () => {
    const bot = new LaunchWeekBot({
      chats: true,
      paths: ["dream", "sell"],
      wrong: ["test-bench", "dream-2", "sell-2"],
    });
    expect(bot.week()).toEqual(ALL_DAYS);
    expect(bot.trouble).toEqual([]);
  });

  it("lets each answer in the decision pick its own headline", () => {
    const titles = ([0, 1, 2] as const).map((answer) => {
      const bot = new LaunchWeekBot({ answer });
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

describe("Launch Week's objectives", () => {
  it("stops a week that did nothing on Monday", () => {
    const g = new Playtest(launchWeek());
    g.endDay();
    expect(g.run.dayReport(0)?.passed).toBe(false);
  });

  it.each(AVATARS)("lets %s pass Thursday by reading what Hosts and Experts ask", (avatar) => {
    for (let seed = 1; seed <= 4; seed += 1) {
      const { run } = new Playtest(launchWeek(avatar), { seed });
      for (const person of ["nell", "bea", "rosa", "otto", "hana", "felix"])
        for (let talk = 0; talk < 3; talk += 1) {
          answerSocial(run, `${person}-at-work`, "good");
        }
      expect(run.social.warmth).toBeGreaterThanOrEqual(25);
      expect(run.social.competence).toBeGreaterThanOrEqual(10);
    }
  });
});

describe("Launch Week's social questions", () => {
  const files = launchWeek().files;
  const questions = files.socialQuestionBank?.questions ?? [];

  it("are three per coworker, each with one good, one okay and one poor answer and a reply", () => {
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

  it("pay for reading: always pressing the same button earns far less", () => {
    const main = {
      host: "warmth",
      expert: "competence",
      driver: "assertiveness",
      keeper: "conventionality",
    } as const;
    const total = (choose: (run: WorkWeekRun, id: string) => void): number => {
      const { run } = new Playtest(launchWeek());
      const before = { ...run.social };
      for (const c of files.setup.coworkerPlacements)
        for (let talk = 0; talk < 3; talk += 1) choose(run, c.id);
      return Object.values(main).reduce((sum, axis) => sum + run.social[axis] - before[axis], 0);
    };
    const reading = total((run, id) => {
      answerSocial(run, id, "good");
    });
    for (const button of [0, 1, 2])
      expect(total((run, id) => void run.testSocial(id, button))).toBeLessThan(reading / 3);
  });
});

describe("Launch Week's locks", () => {
  it("open by themselves in time for the day that needs them", () => {
    const g = new Playtest(launchWeek());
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
