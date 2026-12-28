/** The day results: the "New best" record and the line about tomorrow (SCR-2280). */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runProgress } from "../../src/app/play/run-progress";
import { MemoryStorage } from "../../src/platform/storage-memory";

interface Day {
  day: string;
  teaser?: string;
}

const worlds = readdirSync("content/story", { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);

describe("tomorrow's teaser", () => {
  it.each(worlds)("is on every day of %s that has a next day", (name) => {
    const { scenarios } = JSON.parse(
      readFileSync(`content/story/${name}/cfg/scenarios.json`, "utf8"),
    ) as { scenarios: { id: string; objectives: Day[] }[] };
    for (const s of scenarios) {
      s.objectives.forEach((d, n) => {
        const last = n === s.objectives.length - 1;
        expect(d.teaser === undefined, `${s.id} ${d.day}`).toBe(last);
      });
    }
  });
});

describe("a new best", () => {
  const storage = new MemoryStorage();
  const play = () => runProgress(storage, () => undefined, { id: "w", scenario: "s" });
  const day = (n: number, pp: number) => ({ day: n, dayEp: 0, pp });

  it("is not stamped on a first play, which has nothing to beat", async () => {
    const run = play();
    expect((await run.onDayEnd(day(0, 10))).record).toBeUndefined();
    expect((await run.onDayEnd(day(1, 20))).record).toBeUndefined();
  });

  it("is stamped once when a run passes the earlier best", async () => {
    const run = play();
    expect((await run.onDayEnd(day(0, 15))).record).toBeUndefined();
    expect((await run.onDayEnd(day(1, 25))).record).toBe(true);
    expect((await run.onDayEnd(day(2, 30))).record).toBeUndefined();
  });

  it("is not stamped for a day that was not passed", async () => {
    const run = play();
    expect((await run.onDayEnd({ ...day(0, 99), failed: true })).record).toBeUndefined();
  });
});
