import { describe, expect, it } from "vitest";
import { mapInfo, type MapCommand, type MapPoi } from "../../src/game/map-info";
import { TimerBar } from "../../src/game/minigames/TimerBar";
import { runCheat } from "../../src/game/cheats";
import { bonusSeconds, mapLegend } from "../../src/game/perks-in-play";
import {
  activePerks,
  lockedPerks,
  epCap,
  offeredPerks,
  PERKS,
  type PerkId,
  type World,
} from "../../src/workweek";
import {
  buyAllPerks,
  buyPerk,
  canBuyAll,
  capEp,
  emptyProgress,
  ownedPerks,
  parseProgress,
  recordBonus,
  recordDay,
  refundAllPerks,
  refundPerk,
  reprice,
  resetScores,
  toggleEquip,
} from "../../src/app/worlds/progress";
import { Playtest } from "../helpers/playtest";
import { longer, testWorld } from "../helpers/test-world";

const world = testWorld("tutorial-perks");
const never = (): Promise<never> => new Promise(() => undefined);
const collectibles = testWorld("tutorial-collectibles");

/** The test world played with `perks` equipped. */
const withPerks = (...perks: PerkId[]): Playtest => playing(world, ...perks);

/** `base` played with `perks` equipped and every other perk locked. */
const playing = (base: World, ...perks: PerkId[]): Playtest => {
  const locked = lockedPerks(world.files.perks, perks);
  const played = { ...base.scenario!, perks, lockedPerks: locked };
  return new Playtest({ ...base, scenario: played }, { seed: 3 });
};

/** The buttons of a map popup on the floor the player is on. */
const commands = (g: Playtest, kind: MapPoi["kind"], id: string): readonly MapCommand[] => {
  const floorId = g.floorId();
  return mapInfo(g.mapSources(floorId), { kind, id, floorId })?.commands ?? [];
};
const teleportButton = (g: Playtest, kind: MapPoi["kind"], id: string): MapCommand | undefined =>
  commands(g, kind, id).find((c) => c.teleport !== undefined);

describe("Tutorial: Perks", () => {
  it("banks enough on the first morning to buy a perk of every tier", () => {
    const g = new Playtest(world, { seed: 3 });
    expect(g.walkToComputer()).toBe(true);
    for (const m of g.useComputer() ?? []) g.run.markRead(m.id);
    expect(g.accept("mon-shelf-check")).toBeTruthy();
    expect(g.walkToPickup("break-shelf")).toBe(true);
    g.answerTrivia(g.tasks("active")[0]!.id, true);
    expect(g.run.ep).toBeGreaterThanOrEqual(400);

    const offered = offeredPerks(world.files.perks);
    let p = recordDay(emptyProgress(), {
      scenario: "alice",
      pp: 1,
      dayEp: g.run.ep,
      at: "2026-12-23T00:00:00Z",
      day: 1,
    });
    // A perk asks for every earlier tier of its theme (SCR-1961).
    const earlier = ["projecting-voice", "people-greeter", "grace-period", "two-in-the-tank"];
    const picked = ["first-impression", "quick-recharge", "networker"];
    for (const id of ["first-impression", ...earlier, "quick-recharge", "thick-skin", "networker"])
      p = buyPerk(p, id, offered.find((x) => x.id === id)!.cost);
    for (const id of picked) {
      const tier = offered.find((x) => x.id === id)!.tier;
      p = toggleEquip(
        p,
        id,
        offered.filter((x) => x.tier === tier).map((x) => x.id),
      );
    }
    expect(p.ep).toBe(g.run.ep - 325);
    expect(parseProgress(JSON.stringify(p))).toEqual(p);
    expect(activePerks(world.files.perks, ownedPerks(p), p.perks!.equipped)).toEqual([
      "quick-recharge",
      "first-impression",
      "networker",
    ]);
    // Refunds give back what was paid; the data wipe takes perks too.
    expect(refundPerk(p, "networker").ep).toBe(p.ep + 100);
    expect(refundAllPerks(p)).toMatchObject({ ep: g.run.ep });
    expect(refundAllPerks(p).perks).toBeUndefined();
    expect(resetScores(p).perks).toBeUndefined();
  });

  it("equips one perk per tier, and only owned ones count", () => {
    let p = { ...emptyProgress(), ep: 100 };
    p = buyPerk(p, "grace-period", 25);
    p = buyPerk(p, "first-impression", 25);
    p = toggleEquip(p, "grace-period", ["grace-period", "first-impression"]);
    p = toggleEquip(p, "first-impression", ["grace-period", "first-impression"]);
    expect(p.perks?.equipped).toEqual(["first-impression"]);
    expect(activePerks(world.files.perks, ownedPerks(p), ["thick-skin"])).toEqual([]);
    const off = { ...world.files.perks!, enabled: false };
    expect(activePerks(off, new Set(), [])).toEqual([]);
    expect(activePerks({ ...off, all: "enabled" }, new Set(), [])).toHaveLength(
      Object.keys(PERKS).length,
    );
  });

  it("Tutorial: Perks pays enough for every perk in one task", () => {
    const reward = world.files.taskBank.tasks[0]!.reward;
    expect(reward.ep).toBe(epCap(world.files.perks));
  });

  it("buys every perk at once only when the EP covers them all", () => {
    const offered = offeredPerks(world.files.perks);
    const cap = epCap(world.files.perks)!;
    const short = { ...emptyProgress(), ep: cap - 1 };
    expect(canBuyAll(short, offered)).toBe(false);
    expect(buyAllPerks(short, offered)).toBe(short);
    const all = buyAllPerks({ ...emptyProgress(), ep: cap }, offered);
    expect(all.ep).toBe(0);
    expect(ownedPerks(all).size).toBe(offered.length);
    expect(canBuyAll(all, offered)).toBe(false);
  });

  it("stops the pool at the price of every perk, refunds included", () => {
    const cap = epCap(world.files.perks)!;
    expect(cap).toBe(offeredPerks(world.files.perks).reduce((n, p) => n + p.cost, 0));
    const day = { scenario: "alice", pp: 0, at: "2026-12-23T00:00:00Z", cap };
    let p = buyPerk({ ...emptyProgress(), ep: cap - 10 }, "thick-skin", 100);
    p = recordDay(p, { ...day, day: 1, dayEp: 130 });
    expect(p.ep).toBe(cap - 100);
    expect(p.banked?.alice?.["1"]).toBe(10);
    expect(refundPerk(p, "thick-skin").ep).toBe(cap);
    expect(recordDay(p, { ...day, day: 2, dayEp: 50 })).toMatchObject({ ep: p.ep });
    expect(recordBonus(p, "alice", 40, cap).ep).toBe(p.ep);
    expect(capEp({ ...emptyProgress(), ep: cap + 500 }, cap).ep).toBe(cap);
  });

  it("opens the computer from anywhere only with Remote Work", () => {
    expect(withPerks("remote-work").run.hasPerk("remote-work")).toBe(true);
    expect(withPerks().run.hasPerk("remote-work")).toBe(false);
  });

  it("banks a finished week's bonus only above the best one", () => {
    const once = recordBonus(emptyProgress(), "alice", 80);
    expect(once.ep).toBe(80);
    expect(recordBonus(once, "alice", 60).ep).toBe(80);
    expect(recordBonus(once, "alice", 90).ep).toBe(90);
  });

  it("changes the run as each perk says", () => {
    const plain = withPerks().run;
    expect(withPerks("first-impression").run.reputation).toBe(plain.reputation + 20);
    expect(withPerks("networker").run.socialCap).toBe(plain.socialCap + 1);
    expect(withPerks("quick-recharge").run.helpCooldownMinutes).toBe(plain.helpCooldownMinutes / 2);

    const two = withPerks("two-in-the-tank").run;
    expect(two.useHint()).toBe(true);
    expect(two.help).toMatchObject({ ready: true, charges: 1 });
    expect(two.useHint()).toBe(true);
    expect(two.help).toMatchObject({ ready: false, minutesLeft: two.helpCooldownMinutes });
  });

  it("grays quiz answers and keeps the right one", () => {
    const run = (...perks: PerkId[]) => {
      const g = withPerks(...perks);
      g.walkToComputer();
      g.useComputer();
      g.accept("mon-shelf-check");
      g.walkToPickup("break-shelf");
      const a = g.tasks("active")[0]!;
      const q = a.trivia!.questions[0]!;
      const gray = () => a.trivia!.eliminated[q.id] ?? [];
      const before = gray().length;
      g.run.helpTrivia(a.id);
      expect(gray()).not.toContain(q.correctChoiceId);
      return [before, gray().length];
    };
    expect(run()).toEqual([0, 2]);
    expect(run("process-of-elimination")).toEqual([2, 4]);
  });

  it("moves deadlines to the end of the day", () => {
    const g = withPerks("grace-period");
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-shelf-check");
    expect(g.tasks("active")[0]!.offer.deadline.at).toBe("17:00");
  });

  /** A room of the start floor other than the player's own. */
  const otherRoom = (g: Playtest): string =>
    g.models.get(g.floorId()).rooms.find((r) => r.id !== g.roomId() && r.interiorPoint)!.id;
  /** Walks to the middle of a room and returns the seconds it took, in simulation steps. */
  const walk = (g: Playtest, roomId: string): number => {
    const from = g.sim.tick;
    expect(g.walkToRoom(g.floorId(), roomId)).toBe(true);
    return g.sim.tick - from;
  };

  it("walks faster with Brisk Walk, and with Errand Runner per task done", () => {
    const plain = withPerks();
    const room = otherRoom(plain);
    expect(walk(withPerks("brisk-walk"), room)).toBeLessThan(walk(plain, room));

    const g = withPerks("brisk-walk", "second-wind");
    expect(g.run.walkPace()).toBeCloseTo(1.15);
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-shelf-check");
    g.walkToPickup("break-shelf");
    g.answerTrivia(g.tasks("active")[0]!.id, true);
    expect(g.run.walkPace()).toBeCloseTo(1.2);
  });

  it("teleports back to the computer, with a cooldown Quick Recharge halves", () => {
    for (const [perks, minutes] of [
      [["back-to-work"], 240],
      [["back-to-work", "quick-recharge"], 120],
    ] as const) {
      const g = withPerks(...perks);
      const start = g.position();
      const desk = g.roomId()!;
      walk(g, otherRoom(g));
      const button = teleportButton(g, "room", desk)!;
      expect(button).toMatchObject({ label: "Teleport", disabled: false });
      expect(g.teleportBy(button)).toBe(true);
      expect(g.distanceTo(start)).toBeLessThan(0.1);
      expect(teleportButton(g, "room", desk)).toMatchObject({
        label: `Teleport (${String(minutes)} min)`,
        disabled: true,
      });
      g.wait(minutes);
      expect(teleportButton(g, "room", desk)!.disabled).toBe(false);
    }
  });

  it("hops to a room already entered, and shows what unlocks a locked teleport", () => {
    const g = withPerks("room-hop");
    const room = otherRoom(g);
    expect(teleportButton(g, "room", room)).toBeUndefined();
    walk(g, room);
    g.walkToComputer();
    expect(g.teleportBy(teleportButton(g, "room", room)!)).toBe(true);
    expect(g.roomId()).toBe(room);

    expect(teleportButton(withPerks(), "room", room)).toMatchObject({
      disabled: true,
      title: "Unlocks with perk: Room Hop",
    });
  });

  it("reaches the computer with Room Hop as well as Back to Work (SCR-1910)", () => {
    const g = withPerks("room-hop");
    const desk = g.roomId()!;
    const start = g.position();
    walk(g, otherRoom(g));
    const button = teleportButton(g, "room", desk)!;
    expect(button).toMatchObject({ id: "teleport:room-hop", disabled: false });
    expect(g.teleportBy(button)).toBe(true);
    expect(g.roomId()).toBe(desk);
    expect(g.distanceTo(start)).toBeLessThan(4);
    expect(teleportButton(g, "room", desk)).toMatchObject({ disabled: true });
    expect(mapLegend(["computer"], g.run).notes.computer).toBe("(Teleport)");

    // With both, the other one is ready while the first recharges.
    const both = withPerks("back-to-work", "room-hop");
    walk(both, otherRoom(both));
    expect(both.teleportBy(teleportButton(both, "room", desk)!)).toBe(true);
    walk(both, otherRoom(both));
    expect(teleportButton(both, "room", desk)).toMatchObject({
      id: "teleport:room-hop",
      disabled: false,
    });

    expect(teleportButton(withPerks(), "room", desk)!.why).toBe(
      "Needs the perk Back to Work or Room Hop.",
    );
  });

  it("takes the Express Pass to the stairs or elevator of a visited floor", () => {
    const g = playing(testWorld("tutorial-locked-floors"), "express-pass");
    const zone = g.models.get(g.floorId()).connectors[0]!;
    expect(g.teleportBy(teleportButton(g, "link", zone.connectorId)!)).toBe(true);
    expect(g.distanceTo(zone.arrival)).toBeLessThan(4);
    expect(mapLegend(["stairs"], g.run).notes.stairs).toBe("(Teleport)");
  });

  it("knows every floor with Insider's Map", () => {
    const floors = world.office.spec.floors.map((f) => f.id);
    const g = withPerks("insiders-map");
    expect(floors.every((id) => g.discovery.visitedFloor(id))).toBe(true);
    expect(floors.every((id) => withPerks().mapSources(id).discovered)).toBe(floors.length === 1);
  });

  it("marks rooms that hold a collectible with Treasure Sense", () => {
    const marks = (g: Playtest) =>
      g.mapSources(g.floorId()).markers.filter((m) => m.kind === "treasure");
    expect(marks(playing(collectibles))).toEqual([]);
    expect(marks(playing(collectibles, "treasure-sense")).length).toBeGreaterThan(0);
  });

  it("leaves doors open behind with Hold the Door", () => {
    const openAfter = (...perks: PerkId[]) => {
      const g = withPerks(...perks);
      walk(g, otherRoom(g));
      g.walkToComputer();
      return g.state().openDoors.length;
    };
    expect(openAfter("hold-the-door")).toBeGreaterThan(openAfter());
  });

  it("adds bonus seconds, in their own color, with Extra Seconds", () => {
    expect(bonusSeconds(withPerks().run)).toBe(0);
    expect(bonusSeconds(withPerks("extra-seconds").run)).toBe(5);
    const bar = TimerBar({ left: 30, total: 30, bonus: 5, label: "left" });
    expect(bar.props).toMatchObject({ "aria-label": "35 s left" });
    expect(JSON.stringify(bar)).toContain("mg__timebar-bonus");
  });

  it("never loses social capital with Social Butterfly", () => {
    const totals = (g: Playtest) => {
      const id = g.scene.spots[0]!.id;
      while (g.run.socialQuestion(id)) g.run.testSocial(id, 2);
      return g.run.socialAwards.flatMap((a) => Object.values(a.scores));
    };
    expect(totals(withPerks("projecting-voice")).every((n) => n >= 0)).toBe(true);
  });

  it("solves a quiz outright with Mastermind", () => {
    const g = withPerks("better-hints");
    g.walkToComputer();
    g.useComputer();
    g.accept("mon-shelf-check");
    g.walkToPickup("break-shelf");
    const a = g.tasks("active")[0]!;
    expect(g.run.canHelpTrivia(a.id)).toBe(true);
    g.run.helpTrivia(a.id);
    expect(a).toMatchObject({ status: "completed", quality: 1, solvedByHint: true });
    expect(g.run.help.ready).toBe(false);
  });

  it("teleports to a person with Networker, on a 4 hour cooldown", () => {
    const g = withPerks("networker");
    expect(g.run.useTeleport("networker")).toBe(true);
    expect(g.run.teleportWait("networker")).toBe(240);
  });

  it("runs the tester codes, which set no PP record", () => {
    const plain = withPerks().run;
    const said: string[] = [];
    const ends: number[] = [];
    const type = (text: string) =>
      said.push(
        runCheat(text, {
          run: plain,
          progress: { found: [], onFound: () => undefined, onDayEnd: never, fillEp: () => 7 },
          endWeek: (day) => ends.push(day),
        }) ?? "",
      );
    for (const code of ["hello", "/EPM", "/unl", "/auto", "/win"]) type(code);
    expect(said).toEqual([
      "",
      "/epm: your EP pool is full (7).",
      "/unl: every door and floor is unlocked.",
      "/auto: auto play now earns EP and PP.",
      "/win: the run is won.",
    ]);
    expect(ends).toEqual([plain.dayCount - 1]);
    expect(plain.dayReport(plain.dayCount - 1)?.passed ?? true).toBe(true);
    const day = { scenario: "alice", pp: 9, dayEp: 5, at: "2026-12-26T00:00:00Z", day: 1 };
    expect(recordDay(emptyProgress(), { ...day, noRecord: true }).best).toEqual({});
  });

  it("gives back what a perk now costs less than was paid", () => {
    const offered = offeredPerks(world.files.perks);
    let old = { ...emptyProgress(), ep: 175 };
    for (const id of ["first-impression", "projecting-voice", "people-greeter"])
      old = buyPerk(old, id, 25);
    old = buyPerk(old, "thick-skin", 100);
    // Thick Skin without the tier below it is given back whole (SCR-1961).
    const alone = buyPerk({ ...emptyProgress(), ep: 100 }, "thick-skin", 100);
    expect(reprice(alone, offered)).toMatchObject({ ep: 100 });
    expect(reprice(old, offered)).toMatchObject({ ep: 50, perks: { owned: { "thick-skin": 50 } } });
  });

  it("offers a locked button for People Greeter", () => {
    expect(withPerks().run.perkLock("people-greeter")).toBe("Unlocks with perk: People Greeter");
    expect(withPerks("people-greeter").run.perkLock("people-greeter")).toBeUndefined();
  });

  it("puts back what every perk holds when a morning is reloaded, again and again", () => {
    const g = withPerks("insiders-map", "back-to-work", "two-in-the-tank");
    const floors = world.office.spec.floors.map((f) => f.id);
    const start = {
      day: 0,
      run: g.run.snapshot(),
      stats: g.stats.snapshot(),
      discovery: { rooms: [] },
      logs: { events: [], chat: [], ai: [] },
    };
    const desk = g.roomId()!;
    for (let again = 0; again < 3; again += 1) {
      expect(g.run.useHint()).toBe(true);
      expect(g.run.useHint()).toBe(true);
      walk(g, otherRoom(g));
      expect(g.teleportBy(teleportButton(g, "room", desk)!)).toBe(true);
      // Reload while standing where the run started, as the reported fault needed.
      g.resume(start);
      expect(teleportButton(g, "room", desk)).toMatchObject({
        id: "teleport:back-to-work",
        label: "Teleport",
        disabled: false,
      });
      expect(g.mapSources(g.floorId()).markers.some((m) => m.kind === "computer")).toBe(true);
      expect(floors.every((id) => g.discovery.visitedFloor(id))).toBe(true);
      expect(g.run.help).toMatchObject({ ready: true, charges: 2 });
    }
  });

  it("shuts the doors Hold the Door opened since the reloaded morning", () => {
    const g = playing(longer(world), "hold-the-door");
    g.endDay();
    const tuesday = g.saves.at(-1)!;
    g.nextDay();
    const before = g.sim.doors.kept().length;
    walk(g, otherRoom(g));
    expect(g.sim.doors.kept().length).toBeGreaterThan(before);
    g.resume(tuesday);
    expect(g.sim.doors.kept()).toHaveLength(before);
  });
});
