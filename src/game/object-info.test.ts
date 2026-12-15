import { describe, expect, it } from "vitest";
import { pixelToPlan, type Vec2 } from "../core";
import { FloorModelCache } from "../world";
import { loadPreset } from "../../test/helpers/presets";
import { objectAt, roomTitle } from "./object-info";

const spec = loadPreset("preset-loop-office");
const cache = new FloorModelCache(spec);
const f1 = cache.get("f1");
const floor1 = spec.floors[0]!;
const at = (p: Vec2) => objectAt(spec, f1, pixelToPlan(floor1.transform, p));

describe("object info menu (issue #11, SCR-020)", () => {
  it("offers to use a stairwell, or just walk to it", () => {
    const info = at([254, 250]);
    expect(info?.title).toBe("Stair A");
    expect(info?.lines).toEqual(["Stairs", "Serves Floor 1, Floor 2, Floor 3"]);
    expect(info?.actions.map((a) => a.id)).toEqual(["use", "go"]);
    expect(at([505, 320])?.actions[0]?.label).toBe("Call the elevator");
  });

  it("names props, their room and start desks", () => {
    expect(at([590, 550])).toMatchObject({
      title: "Vending machine",
      lines: ["In 1123 · Vending"],
    });
    expect(at([450, 540])?.title).toBe("Cafe");
    expect(at([570, 90])?.title).toBe("Printer");
    const f2 = cache.get("f2");
    const desk = objectAt(spec, f2, pixelToPlan(spec.floors[1]!.transform, [100, 300]));
    expect(desk).toMatchObject({
      title: "Hoteling desk",
      lines: ["In A201 · Hoteling west", "Start desk"],
    });
  });

  it("shows door state: open, closed into a restricted room, to outside", () => {
    expect(at([800, 160])).toMatchObject({
      title: "Door",
      lines: ["Between 1130 · Reception and IT-1 · IT", "Closed: restricted area"],
    });
    expect(at([210, 160])?.lines).toEqual(["Between North-west corridor and 1102", "Open"]);
    expect(at([260, 600])?.title).toBe("Double door to outside");
    expect(at([450, 184])).toMatchObject({ title: "Opening" });
    expect(at([450, 184])?.lines).toHaveLength(1);
  });

  it("returns nothing for bare floor", () => {
    expect(at([300, 184])).toBeUndefined();
  });

  it("titles rooms by label and name, else by type", () => {
    expect(roomTitle(undefined)).toBe("Outside");
    expect(roomTitle(f1.rooms.find((r) => r.type === "stair"))).toBe("Stair A");
    const bare = { ...f1.rooms[0]!, label: undefined, name: undefined };
    expect(roomTitle(bare)).toBe("Office");
  });
});
