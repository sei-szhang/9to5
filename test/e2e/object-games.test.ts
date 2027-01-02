import { describe, expect, it } from "vitest";
import { itemMarks, MINIGAME_TYPES, rulesOf } from "../../src/workweek";
import { builtinProp } from "../../src/game/props";
import { minigameLooks } from "../../src/game/minigames/looks";
import { rewardNotice } from "../../src/game/layer/reward-notices";
import { glbJson } from "../../src/workweek/glb";
import { fixtureWorld } from "../helpers/test-world";
import { Playtest } from "../helpers/playtest";
import { paying } from "../helpers/paying";

/** Objects that offer a minigame (SCR-1050): a small EP once a day, then practice. */
describe("object games", () => {
  const start = () => new Playtest(paying(fixtureWorld("object-games")), { seed: 7 });
  const id = "obj-copier-jam";

  /** Walks to the object and solves or fails what is open. */
  const submit = (g: Playtest, attemptId: string): void => {
    g.run.submitGame(attemptId, [], 0);
  };

  it("has a built-in model for every game", () => {
    for (const game of ["sudoku", ...MINIGAME_TYPES]) {
      const glb = builtinProp(`game-${game}`);
      expect(glb && glbJson(new Uint8Array(glb)), game).toBeDefined();
    }
    for (const t of start().run.files.setup.objectTasks ?? [])
      if (!t.activity.gameType.startsWith("sudoku"))
        expect(rulesOf(t.activity.gameType as (typeof MINIGAME_TYPES)[number])).toBeDefined();
  });

  it("can be walked up to, pays EP only, once a day", () => {
    const g = start();
    const spot = g.scene.pickups.find((p) => p.id === id)!;
    expect(spot.label).toBe("Play with Old Chompy");
    expect(g.walkTo(spot.floorId, spot.approach)).toBe(true);
    expect(itemMarks(g.run).get(id)).toBe("!");

    const before = { ep: g.run.ep, pp: g.run.pp, social: g.run.snapshot().social };
    const done: string[] = [];
    g.run.onCompleted((a) => done.push(rewardNotice(a)));
    const game = g.run.playObject(id)!;
    expect(game.game?.level.difficulty).toBe("easy");
    expect(itemMarks(g.run).get(id)).toBe("flag");
    // Started once: it is resumed, not started over.
    expect(g.run.playObject(id)).toBe(game);
    submit(g, game.id);

    expect(g.run.ep).toBe(before.ep + 2);
    expect(g.run.pp).toBe(before.pp);
    expect(g.run.snapshot().social).toEqual(before.social);
    expect(done).toEqual(["Old Chompy: +2 EP."]);
    expect(itemMarks(g.run).has(id)).toBe(false);
    expect(g.run.objectOffer(id)?.fresh).toBe(false);
    // None of it is one of the player's tasks.
    expect(g.run.attempts.size).toBe(0);
  });

  it("can be practiced without end, for nothing", () => {
    const g = start();
    const seeds = new Set<number>();
    for (let i = 0; i < 3; i += 1) {
      const a = g.run.practiceObject(id)!;
      seeds.add(a.game!.seed);
      submit(g, a.id);
      expect(a.status).toBe("completed");
    }
    expect(seeds.size).toBe(3);
    expect(g.run.ep).toBe(0);
    expect(g.run.objectOffer(id)?.fresh).toBe(true);
    // Help costs a practice game nothing.
    const a = g.run.practiceObject(id)!;
    expect(g.run.helpGame(a.id)).toBe(true);
    expect(g.run.help.ready).toBe(true);
  });

  it("uses up today's game when abandoned, and offers a harder one later in the week", () => {
    const g = start();
    const game = g.run.playObject(id)!;
    g.run.abandon(game.id);
    expect(g.run.objectOffer(id)?.fresh).toBe(false);
    expect(g.run.playObject(id)?.status).toBe("abandoned");
    expect(g.run.practiceObject(id)).toBeDefined();

    g.run.advance(2, 9 * 60);
    expect(g.run.objectOffer(id)).toMatchObject({ fresh: true, ep: 4, difficulty: "hard" });
    expect(g.run.playObject(id)?.game?.level.difficulty).toBe("hard");
  });

  it("carries the world's own words and logo for its games", () => {
    const g = start();
    const looks = minigameLooks(g.run, fixtureWorld("object-games").images);
    expect(looks.texts.map((t) => t.gameType)).toEqual(["copier-jam"]);
    expect(looks.logo).toMatch(/^data:image/);
  });

  it("forgets the day's game when the day is played again", () => {
    const g = start();
    const morning = g.run.snapshot();
    submit(g, g.run.playObject(id)!.id);
    g.run.restore(morning);
    expect(g.run.ep).toBe(0);
    expect(g.run.objectOffer(id)?.fresh).toBe(true);
  });
});
