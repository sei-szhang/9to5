import { describe, expect, it } from "vitest";
import {
  addPreset,
  parseDecorDoc,
  presetIdProblem,
  presetUses,
  removePreset,
  renamePreset,
  shownColors,
  withColor,
  withPreset,
} from "./decor-doc";

const doc = {
  presets: [
    { id: "main", label: "Main", floorColor: "#111111", wallColor: "#222222" },
    { id: "red", label: "Red wall", wallColor: "#aa0000" },
  ],
};

const finishes = JSON.stringify({
  id: "f",
  defaultPresetId: "main",
  roomOverrides: [
    { floorId: "1", spaceId: "a", presetId: "red" },
    { floorId: "1", spaceId: "b", windows: false },
  ],
});

const GAME = { floor: "#c9ced6", wall: "#f2f1ed" };

describe("decor edits", () => {
  it("reads a bank and refuses what is not one", () => {
    expect(parseDecorDoc(JSON.stringify(doc))?.presets).toHaveLength(2);
    expect(parseDecorDoc("{")).toBeUndefined();
    expect(parseDecorDoc('{"presets":[1]}')).toBeUndefined();
  });

  it("adds, copies, changes and removes finishes under free ids", () => {
    const added = addPreset(addPreset(doc));
    expect(added.presets.map((p) => p.id)).toEqual(["main", "red", "new-finish", "new-finish-2"]);
    const copy = addPreset(doc, doc.presets[1]).presets[2];
    expect(copy).toEqual({ id: "red-copy", label: "Red wall copy", wallColor: "#aa0000" });
    expect(removePreset(doc, 0).presets).toEqual([doc.presets[1]]);
    expect(withPreset(doc, 1, { id: "blue" }).presets[1]).toEqual({ id: "blue" });
  });

  it("sets a color and takes it out again", () => {
    const red = doc.presets[1] ?? {};
    const floored = withColor(red, "floorColor", "#333333");
    expect(floored).toEqual({ ...red, floorColor: "#333333" });
    expect(withColor(floored, "floorColor", undefined)).toEqual(red);
  });

  it("refuses an id that is taken or badly formed", () => {
    expect(presetIdProblem(doc, 1, "main")).toContain("already has");
    expect(presetIdProblem(doc, 1, "Blue Room")).toContain("lower-case");
    expect(presetIdProblem(doc, 1, "red")).toBeUndefined();
  });

  it("counts where a finish is used and renames it there", () => {
    expect(presetUses([finishes], "main")).toEqual({ isDefault: true, rooms: 0 });
    expect(presetUses([finishes, undefined, "{"], "red")).toEqual({ isDefault: false, rooms: 1 });
    const texts = new Map([["finishes.json", finishes]]);
    const [changed] = renamePreset(texts, ["finishes.json"], "red", "crimson");
    expect(changed?.[0]).toBe("finishes.json");
    expect(presetUses([changed?.[1]], "crimson").rooms).toBe(1);
    const [def] = renamePreset(texts, ["finishes.json"], "main", "base");
    expect(presetUses([def?.[1]], "base").isDefault).toBe(true);
    expect(renamePreset(texts, ["finishes.json"], "unused", "x")).toEqual([]);
  });

  it("shows a finish's own color, else the default finish's, else the game's", () => {
    const red = doc.presets[1] ?? {};
    expect(shownColors(doc, red, [finishes], GAME)).toEqual({ floor: "#111111", wall: "#aa0000" });
    expect(shownColors(doc, red, [], GAME)).toEqual({ floor: GAME.floor, wall: "#aa0000" });
    expect(shownColors(doc, { wallColor: "#a" }, [], GAME)).toEqual(GAME);
  });
});
