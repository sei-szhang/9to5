import { describe, expect, it } from "vitest";
import { knownFloorAccess } from "../../src/game/access-map";
import { Discovery } from "../../src/game/discovery";
import { Playtest } from "../helpers/playtest";
import { testScenario } from "../helpers/test-scenario";

const F1 = "f1-floor";
const EAST = "f1-door-office-east";
const STORAGE = "f1-door-storage";

/** Locked doors and floors, played (SCR-201 to SCR-204). */
describe("Test: Locked doors and Test: Locked floors", () => {
  const doors = testScenario("test-locked-doors");
  const floors = testScenario("test-locked-floors");
  // A slow clock, so the walks of a test stay well before the 9:20 unlock.
  const game = (s = doors): Playtest => new Playtest(s, { dayLengthMinutes: 60 });

  it("refuses a locked door with a message, and opens it at its time", () => {
    const g = game();
    expect(g.walkToRoom(F1, "f1-office-east")).toBe(false);
    expect(g.roomId()).toBe("f1-corridor");
    expect(g.minute).toBeLessThan(9 * 60 + 20);
    expect(g.notices).toEqual(["East office 102 is locked until Mon 9:20 AM."]);
    expect(g.state().openDoors).not.toContain(EAST);
    // Pushing on does not repeat the message or open the door.
    g.walkToRoom(F1, "f1-office-east");
    expect(g.notices).toHaveLength(1);

    g.skipTo(0, 9 * 60 + 20);
    expect(g.notifications.map((n) => n.text)).toContain("Now unlocked: East office 102.");
    expect(g.walkToRoom(F1, "f1-office-east")).toBe(true);
    expect(g.roomId()).toBe("f1-office-east");
  });

  it("unlocks floor 2 with the quiz, by stairs and elevator, until the end of the run", () => {
    const g = game(floors);
    const stairs = g.models.get(F1).connectors.find((c) => c.kind === "stairs")!;
    const lift = g.models.get(F1).connectors.find((c) => c.kind === "elevator")!;
    const use = (zone: typeof stairs): void => {
      expect(g.walkTo(F1, zone.position) || g.distanceTo(zone.position) < zone.radius).toBe(true);
      g.interact(zone.connectorId);
    };
    use(stairs);
    expect(g.floorId()).toBe(F1);
    expect(g.sim.choice).toBeUndefined();
    expect(g.notices).toEqual(["Floor 2 is locked. A task can unlock it."]);
    use(lift);
    expect(g.sim.choice).toBeUndefined();
    expect(g.notices[1]).toBe(
      "Floor 2 is locked. A task can unlock it. Floor 3 is locked until Mon 9:30 AM.",
    );

    g.accept("mon-trivia");
    g.answerTrivia("mon-trivia");
    expect(g.notifications.map((n) => n.text)).toContain("Task reward: you unlocked Floor 2.");
    // The elevator now asks; floor 3 is still shown as locked and refuses.
    g.interact(lift.connectorId);
    expect(g.sim.choice?.options.map((o) => [o.floorId, o.locked !== undefined])).toEqual([
      ["f2-floor", false],
      ["f3-floor", true],
    ]);
    g.chooseFloor("f3-floor");
    expect(g.floorId()).toBe(F1);
    expect(g.notices.at(-1)).toBe("Floor 3 is locked until Mon 9:30 AM.");
    expect(g.walkToRoom("f2-floor", "f2-hoteling")).toBe(true);

    g.skipTo(0, 9 * 60 + 30);
    expect(g.walkToRoom("f3-floor", "f3-lounge")).toBe(true);
  });

  it("keeps floor 2 locked after a wrong quiz answer, for the rest of the run", () => {
    const g = game(floors);
    g.accept("mon-trivia");
    g.answerTrivia("mon-trivia", false);
    expect(g.run.attempts.get("mon-trivia")?.status).toBe("completed");
    expect(g.run.access.resultText(["f2-floor"], false)).toBe("Floor 2 stays locked.");
    expect(g.walkToRoom("f2-floor", "f2-hoteling")).toBe(false);
    g.nextDay();
    expect(g.walkToRoom("f2-floor", "f2-hoteling")).toBe(false);
  });

  it("unlocks the copy room with the right answer in Sam's work talk", () => {
    const g = game();
    expect(g.walkToRoom(F1, "f1-copy")).toBe(false);
    expect(g.notices).toEqual(["Copy room 110 is locked. A talk can unlock it."]);
    expect(g.walkToCoworker("sam-in-kitchen")).toBe(true);
    const prompt = g.talkTo("sam-in-kitchen")?.prompt;
    const reply = g.run.answerPrompt("sam-in-kitchen", prompt?.choices[1]?.id ?? "");
    expect(reply?.access).toBe("Unlocks the door to Copy room 110.");
    expect(g.notifications.map((n) => n.text)).toContain(
      "Talk reward: you unlocked Copy room 110.",
    );
    expect(g.walkToRoom(F1, "f1-copy")).toBe(true);
  });

  it("unlocks the supply storage by delivering Devon's parcel", () => {
    const g = game();
    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    const offer = g.talkTo("devon-at-office")?.offer;
    expect(offer?.task.reward.unlock).toEqual([STORAGE]);
    g.accept(offer?.id ?? "");
    expect(g.walkToPickup("west-parcel")).toBe(true);
    expect(g.pickUp("west-parcel")).toHaveLength(1);
    expect(g.walkToCoworker("mira-at-office")).toBe(true);
    expect(g.run.turnIn("mira-at-office")).toHaveLength(1);
    expect(g.run.access.isLocked(STORAGE)).toBe(false);
    expect(g.walkToRoom(F1, "f1-storage")).toBe(true);
  });

  it("opens the team room as soon as Devon's errand is accepted", () => {
    const g = game();
    const team = "f1-door-team-room";
    expect(g.walkToRoom(F1, "f1-team-room")).toBe(false);
    expect(g.notices).toEqual([
      "Team office 103 is locked. Accept “Bring the parcel to Mira” first.",
    ]);
    expect(g.walkToCoworker("devon-at-office")).toBe(true);
    g.accept(g.talkTo("devon-at-office")?.offer?.id ?? "");
    expect(g.run.access.isLocked(team)).toBe(false);
    expect(g.notifications.map((n) => n.text)).toContain("Now unlocked: Team office 103.");
    expect(g.walkToRoom(F1, "f1-team-room")).toBe(true);
  });

  it("opens that door anyway once the errand's deadline passed without it", () => {
    const g = game();
    g.nextDay();
    expect(g.run.access.isLocked("f1-door-team-room")).toBe(false);
  });

  it("starts the conference room door open and closes it once the player came by and left", () => {
    const g = game();
    const conference = "f1-door-conference";
    expect(g.state().openDoors).toEqual([conference]);
    // An open door far away does not explore the room behind it.
    expect(g.discovered(F1, "f1-conference")).toBe(false);
    g.wait(1);
    expect(g.state().openDoors).toEqual([conference]);
    expect(g.walkToRoom(F1, "f1-conference")).toBe(true);
    expect(g.discovered(F1, "f1-conference")).toBe(true);
    expect(g.walkToRoom(F1, "f1-lobby")).toBe(true);
    expect(g.state().openDoors).not.toContain(conference);
    g.nextDay();
    expect(g.state().openDoors).toContain(conference);
  });

  it("shows a lock on the map once the player came across it, with its live state", () => {
    const g = game();
    expect(g.lockMarkers(F1)).toEqual([]);
    g.walkToRoom(F1, "f1-office-east");
    expect(g.lockMarkers(F1).map((m) => [m.kind, m.label])).toEqual([
      ["locked", "East office 102 is locked until Mon 9:20 AM."],
    ]);
    g.skipTo(0, 9 * 60 + 20);
    expect(g.lockMarkers(F1).map((m) => [m.kind, m.label])).toEqual([
      ["unlocked", "East office 102 is unlocked."],
    ]);
    expect(new Discovery(g.discovery.toJSON()).hasEncountered(EAST)).toBe(true);
  });

  it("shows a locked floor once the player came across it, and saves what is known", () => {
    const g = game(floors);
    const floor = (id: string): unknown => knownFloorAccess(g.discovery, g.run.access, id);
    expect(floor("f3-floor")).toBeUndefined();
    const lift = g.models.get(F1).connectors.find((c) => c.kind === "elevator")!;
    g.walkTo(F1, lift.arrival);
    expect(floor("f3-floor")).toEqual({
      locked: true,
      text: "Floor 3 is locked until Mon 9:30 AM.",
    });
    // What the player knows goes into the checkpoint.
    const saved = new Discovery(g.discovery.toJSON());
    expect(saved.hasEncountered("f3-floor")).toBe(true);
  });

  it("does not hold back walking coworkers", () => {
    const g = game();
    let inside = false;
    for (let i = 0; i < 19 && !inside; i += 1) {
      g.wait(1);
      inside = g.coworker("theo-mail-round").roomId === "f1-office-east";
    }
    expect(inside).toBe(true);
    expect(g.run.access.isLocked(EAST)).toBe(true);
  });
});
