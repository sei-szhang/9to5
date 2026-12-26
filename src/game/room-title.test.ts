import { describe, expect, it } from "vitest";
import { FloorModelCache } from "../world";
import { loadPreset } from "../../test/helpers/presets";
import { roomTitle } from "./room-title";

const f1 = new FloorModelCache(loadPreset("preset-loop-office")).get("f1");

describe("roomTitle", () => {
  it("titles rooms by label and name, else by type", () => {
    expect(roomTitle(undefined)).toBe("Outside");
    expect(roomTitle(f1.rooms.find((r) => r.type === "stair"))).toBe("Stair A");
    const bare = { ...f1.rooms[0]!, label: undefined, name: undefined };
    expect(roomTitle(bare)).toBe("Office");
  });
});
