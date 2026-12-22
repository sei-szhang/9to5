import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { Vec2 } from "../../src/core";
import { floorStatus } from "../../src/game/access-map";
import { mapInfo, mapPoiAt, type MapInfo, type MapPoi } from "../../src/game/map-info";
import { loadPackage, type Scenario } from "../../src/workweek";
import { demoScenario } from "../helpers/demo-scenario";
import { Playtest } from "../helpers/playtest";

vi.setConfig({ testTimeout: 60_000 });

const DIR = "content/preset/test-access/";
const F1 = "f1-floor";
const F2 = "f2-floor";

function accessScenario(): Scenario {
  const load = loadPackage(
    (n) => JSON.parse(readFileSync(DIR + n, "utf8")) as unknown,
    "test-access.scnr",
    {
      asset: (p) => new Uint8Array(readFileSync(DIR + p)),
      now: "2000-01-01T00:00:00.000Z",
      appVersion: "test",
    },
  );
  if (!load.scenario) throw new Error("no scenario");
  return load.scenario;
}

/** Taps a plan point of a floor's map, as the full-floor map does, and returns the popup. */
function tap(g: Playtest, floorId: string, point: Vec2): MapInfo | undefined {
  const s = g.mapSources(floorId);
  const poi = mapPoiAt(s, point, 0.3);
  return poi && mapInfo(s, poi);
}

function read(g: Playtest, poi: MapPoi): MapInfo | undefined {
  return mapInfo(g.mapSources(poi.floorId), poi);
}

/** Map info popups on the full-floor map (SCR-230). */
describe("map info popups", () => {
  it("shows a tapped room and walks there with Go here", () => {
    const g = new Playtest(demoScenario(), { seed: 7 });
    const room = g.models.get(F1).rooms.find((r) => r.id !== g.roomId() && r.type === "office")!;
    const info = tap(g, F1, room.interiorPoint!)!;
    expect(info.poi).toEqual({ kind: "room", id: room.id, floorId: F1 });
    expect(info.lines).toContain("Floor 1");
    expect(info.lines).toContain("Not explored yet.");
    const go = info.commands[0]!;
    expect(go.label).toBe("Go here");
    g.walkTo(go.floorId, go.target);
    expect(g.roomId()).toBe(room.id);
    expect(tap(g, F1, room.interiorPoint!)!.lines).not.toContain("Not explored yet.");
  });

  it("follows a walking coworker and lists them in their room", () => {
    const g = new Playtest(demoScenario(), { seed: 7 });
    const id = "priya-wanders";
    const start = g.coworker(id);
    g.walkTo(start.floorId, start.position);
    const { floorId, position } = g.coworker(id);
    const info = tap(g, floorId, position)!;
    expect(info.poi).toEqual({ kind: "person", id, floorId });
    expect(info.title).toBe("Priya Nair");
    expect(info.commands[0]!.target).toEqual(position);

    // The same selection describes them where they have walked to since.
    g.skipTo(0, 9 * 60 + 30);
    for (let i = 0; i < 4000 && !g.coworker(id).moving; i += 1) g.step();
    g.step(60);
    const moved = g.coworker(id);
    expect(moved.position).not.toEqual(position);
    g.discovery.discover(floorId, [moved.roomId]);
    const later = read(g, info.poi)!;
    expect(later.position).toEqual(moved.position);
    expect(later.lines).toContain("Walking");
    const room = read(g, { kind: "room", id: moved.roomId, floorId })!;
    expect(room.lines.find((l) => l.startsWith("Here now:"))).toContain("Priya Nair");
  });

  it("shows a locked door's state once the player has met it", () => {
    const g = new Playtest(accessScenario(), { dayLengthMinutes: 60 });
    const door = g.models.get(F1).doors.find((d) => d.id === "f1-door-office-east")!;
    const locked = "East office 102 is locked until Mon 9:20 AM.";
    expect(tap(g, F1, door.position)!.lines).not.toContain(locked);
    g.walkToRoom(F1, "f1-office-east");
    const info = tap(g, F1, door.position)!;
    expect(info.title).toBe("Door");
    expect(info.lines).toContain(locked);
  });

  it("switches floors with a Go to floor command, disabled while the floor is locked", () => {
    const g = new Playtest(accessScenario(), { dayLengthMinutes: 60 });
    const stairs = g.models.get(F1).connectors.find((c) => c.kind === "stairs")!;
    const toFloor2 = () => tap(g, F1, stairs.position)!.commands.find((c) => c.floorId === F2)!;
    // Not met yet, so nothing gives the lock away.
    expect(toFloor2()).toMatchObject({ label: "Go to Floor 2", disabled: false });
    g.walkTo(F1, stairs.position);
    g.interact(stairs.connectorId);
    expect(toFloor2().disabled).toBe(true);
    expect(tap(g, F1, stairs.position)!.lines).toContain(
      "Floor 2 is locked. A task can unlock it.",
    );

    g.accept("mon-trivia");
    g.answerTrivia("mon-trivia");
    const command = toFloor2();
    expect(command.disabled).toBe(false);
    expect(g.walkTo(command.floorId, command.target)).toBe(true);
    expect(g.floorId()).toBe(F2);
  });

  it("shows a floor's map and status only as the player learns of it", () => {
    const g = new Playtest(accessScenario(), { dayLengthMinutes: 60 });
    const status = () => [F1, F2, "f3-floor"].map((f) => floorStatus(g.discovery, g.run.access, f));
    g.walkToRoom(F1, "f1-corridor");
    expect(status()).toEqual(["unlocked", "unknown", "unknown"]);
    // Nothing on a floor not been to can be tapped.
    const room = g.models.get(F2).rooms.find((r) => r.interiorPoint)!;
    expect(tap(g, F2, room.interiorPoint!)).toBeUndefined();

    const stairs = g.models.get(F1).connectors.find((c) => c.kind === "stairs")!;
    g.walkTo(F1, stairs.position);
    g.interact(stairs.connectorId);
    expect(status()).toEqual(["unlocked", "locked", "unknown"]);

    g.accept("mon-trivia");
    g.answerTrivia("mon-trivia");
    expect(status()[1]).toBe("unlocked");
    expect(tap(g, F2, room.interiorPoint!)).toBeUndefined();
    const found = () => g.notifications.filter((n) => n.text.startsWith("New floor map"));
    expect(found()).toEqual([]);
    g.walkToRoom(F2, room.id);
    expect(found().map((n) => n.text)).toEqual(["New floor map discovered: Floor 2."]);
    expect(tap(g, F2, room.interiorPoint!)).toBeDefined();
  });
});
