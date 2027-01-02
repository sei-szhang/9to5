/** The maps of a live play session: their commands, teleports and what they show. */
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SessionPerks } from "../../src/game/map-info";
import type { PerkId } from "../../src/workweek";
import { FakeRenderer } from "../helpers/fake-renderer";
import { play, type Played } from "../helpers/session";
import { testWorld } from "../helpers/test-world";

const renderers: FakeRenderer[] = [];

vi.mock("../../src/render", async (original) => ({
  ...(await original<object>()),
  createRenderer: () => {
    const fake = new FakeRenderer();
    renderers.push(fake);
    return fake.handle();
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const fake = (): FakeRenderer => {
  const last = renderers.at(-1);
  if (!last) throw new Error("No renderer was made.");
  return last;
};

function start(id: string, options: Parameters<typeof play>[2] = {}): Played {
  return play(testWorld(id), fake, options);
}

const apart = (a: readonly [number, number], b: readonly [number, number]): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

const npc = (p: Played, id: string) => {
  const found = p.scene.spots.find((s) => s.id === id);
  if (!found) throw new Error(`No ${id} here.`);
  return found;
};

/** Perks that are owned, and remember which teleport was spent. */
function owning(...owned: PerkId[]): SessionPerks & { readonly used: PerkId[] } {
  const used: PerkId[] = [];
  return {
    used,
    hasPerk: (id) => owned.includes(id),
    perkLock: () => undefined,
    walkPace: () => 1,
    teleportWait: () => 0,
    useTeleport: (id) => {
      used.push(id);
      return true;
    },
    hasEntered: () => true,
  };
}

describe("map commands", () => {
  it("walks to a point, and up to a thing that stands there", () => {
    const p = start("tutorial-npc-walking");
    const devon = npc(p, "devon-at-office");

    p.session.runMapCommand({
      id: "go",
      label: "Go here",
      floorId: devon.floorId,
      target: devon.position,
      disabled: false,
    });
    p.arrive();

    expect(apart(p.at(), devon.position)).toBeLessThan(2);
    expect(p.session.sim.currentRoom()?.id).toBe(devon.roomId);
  });

  it("walks beside a target nobody can stand on", () => {
    const p = start("tutorial-npc-walking");
    const station = p.scene.station;
    if (!station) throw new Error("No computer.");
    const desk: [number, number] = [station.position[0] + 0.2, station.position[1]];
    p.session.walkToNpc("devon-at-office");
    p.arrive();

    p.session.runMapCommand({
      id: "go",
      label: "Go here",
      floorId: "f1-floor",
      target: desk,
      disabled: false,
    });
    p.arrive();

    expect(apart(p.at(), desk)).toBeLessThan(2);
  });

  it("takes the named stairs to another floor", () => {
    const p = start("tutorial-locked-floors");
    const zone = p.session.sim.model.connectors[0];
    const upstairs = p.session.floorModel("f2-floor").connectors;
    const there = upstairs.find((c) => c.connectorId === zone?.connectorId);
    if (!zone || !there) throw new Error("No way up.");

    p.session.runMapCommand({
      id: "floor:f2-floor",
      label: "Go up",
      floorId: "f2-floor",
      target: there.arrival,
      via: zone.connectorId,
      disabled: false,
    });
    p.until(() => p.session.sim.model.floorId === "f2-floor");
    p.arrive();

    expect(apart(p.at(), there.arrival)).toBeLessThan(1);
  });

  it("jumps at once in a blueprint test", () => {
    const p = start("tutorial-locked-floors");
    const mira = npc(p, "mira-upstairs");

    p.session.runMapCommand({
      id: "jump",
      label: "Teleport",
      floorId: mira.floorId,
      target: mira.approach,
      jump: true,
      disabled: false,
    });
    p.run(0.2);

    expect(p.session.sim.model.floorId).toBe(mira.floorId);
    expect(apart(p.at(), mira.approach)).toBeLessThan(1);
  });

  it("teleports with the perk it names, and stays put without it", () => {
    const perks = owning("express-pass");
    const p = start("tutorial-locked-floors", { perks });
    const mira = npc(p, "mira-upstairs");
    const command = {
      id: "teleport:express-pass",
      label: "Teleport",
      floorId: mira.floorId,
      target: mira.approach,
      teleport: "express-pass" as const,
      disabled: false,
    };

    p.session.runMapCommand(command);

    expect(perks.used).toEqual(["express-pass"]);
    expect(p.session.sim.model.floorId).toBe(mira.floorId);

    const none = { ...owning(), useTeleport: () => false };
    const q = start("tutorial-locked-floors", { perks: none });
    const before = q.at();
    q.session.runMapCommand(command);
    expect(q.at()).toEqual(before);
  });
});

describe("teleports from the menus", () => {
  it("lands beside a person, facing them", () => {
    const perks = owning("networker");
    const p = start("tutorial-npc-walking", { perks });
    const devon = npc(p, "devon-at-office");

    p.session.teleportToNpc(devon.id);
    p.run(0.1);

    expect(perks.used).toEqual(["networker"]);
    // Beside them, not on the spot where they stand.
    expect(apart(p.at(), devon.position)).toBeGreaterThan(0.5);
    expect(apart(p.at(), devon.position)).toBeLessThan(2);
    const [x, z] = p.at();
    const toward = Math.atan2(devon.position[1] - z, devon.position[0] - x);
    expect(Math.cos(toward - p.session.playerFacing())).toBeGreaterThan(0.99);
  });

  it("goes back to the day's start by the computer, or walks there", () => {
    const perks = owning("back-to-work");
    const p = start("tutorial-npc-walking", { perks });
    const home = p.at();
    p.session.walkToNpc("theo-mail-round");
    p.arrive();

    expect(p.session.computerTeleport()).toMatchObject({ perk: "back-to-work", wait: 0 });
    p.session.teleportToComputer();
    p.run(0.1);
    expect(apart(p.at(), home)).toBeLessThan(0.1);
    expect(perks.used).toEqual(["back-to-work"]);

    p.session.walkToNpc("theo-mail-round");
    p.arrive();
    p.session.walkToComputer();
    p.arrive();
    const station = p.scene.station;
    expect(apart(p.at(), station?.position ?? [0, 0])).toBeLessThan(2);
  });

  it("offers no computer teleport without perks", () => {
    const p = start("tutorial-npc-walking");
    const before = p.at();

    expect(p.session.computerTeleport()).toBeUndefined();
    p.session.teleportToComputer();

    expect(p.at()).toEqual(before);
  });
});

describe("what the maps show", () => {
  it("knows the start floor, and another only once the player has been there", () => {
    const p = start("tutorial-locked-floors");

    expect(p.session.floorDiscovered("f1-floor")).toBe(true);
    expect(p.session.floorDiscovered("f2-floor")).toBe(false);
    expect(p.session.mapSources("f2-floor").discovered).toBe(false);
    expect(p.session.mapSources("f1-floor")).toMatchObject({
      floorId: "f1-floor",
      playerFloorId: "f1-floor",
      discovered: true,
    });
    expect(p.session.mapView()).toMatchObject({ floorId: "f1-floor", pos: p.at() });
  });

  it("flags what the run marks as a goal, before its room is explored", () => {
    const p = start("tutorial-npc-walking");
    const far = p.scene.spots.find((s) => s.roomId !== p.session.sim.currentRoom()?.id);
    if (!far) throw new Error("Everyone is here.");

    p.session.setMarks(new Map(), new Map([[far.id, "flag"]]));

    expect(p.session.taskGoals().map((g) => g.id)).toEqual([far.id]);
    const shown = p.session.discoveredMarkers(far.floorId).find((m) => m.id === far.id);
    expect(shown).toMatchObject({ goal: true });
    p.run(0.1);
    expect(p.renderer.last("setUseMarks")).toEqual([new Map([[far.id, "flag"]])]);
  });

  it("takes collected finds out of the office", () => {
    const got = new Set<string>();
    const p = start("tutorial-collectibles", { collected: (id) => got.has(id) });
    const find = p.scene.collectibles[0];
    if (!find) throw new Error("Nothing to find.");

    got.add(find.id);
    p.session.syncCollected();

    expect(p.renderer.last("setCollected")).toEqual([new Set([find.id])]);
  });
});
