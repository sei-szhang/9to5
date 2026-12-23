import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOOK,
  eyeHeightM,
  FACES,
  HEIGHTS,
  SIZES,
  lookParams,
  moodFor,
  resolveLook,
} from "./person";

describe("person look", () => {
  it("fills gaps with the default look", () => {
    expect(resolveLook(undefined)).toEqual(DEFAULT_LOOK);
    expect(resolveLook({ height: "tall" })).toEqual({ ...DEFAULT_LOOK, height: "tall" });
  });

  it("maps height and size to strictly increasing scales", () => {
    const h = HEIGHTS.map((height) => lookParams({ ...DEFAULT_LOOK, height }).scaleY);
    const s = SIZES.map((size) => lookParams({ ...DEFAULT_LOOK, size }).scaleXZ);
    expect(h).toEqual([...h].sort((a, b) => a - b));
    expect(new Set(h).size).toBe(3);
    expect(new Set(s).size).toBe(3);
    expect(s[1]).toBe(1);
    expect(h[1]).toBe(1);
  });

  it("passes colors, hair and face through (clothing color is the body color)", () => {
    const p = lookParams({
      ...DEFAULT_LOOK,
      clothingColor: "#112233",
      skinColor: "#aabbcc",
      hair: false,
      hairColor: "#ff0000",
      face: FACES[2],
    });
    expect(p).toMatchObject({
      clothingColor: "#112233",
      skinColor: "#aabbcc",
      hasHair: false,
      hairColor: "#ff0000",
      face: "happy",
    });
  });

  it("scales eye height with the height attribute", () => {
    expect(eyeHeightM(undefined)).toBeCloseTo(1.6);
    expect(eyeHeightM({ height: "short" })).toBeLessThan(eyeHeightM({ height: "medium" }));
    expect(eyeHeightM({ height: "tall" })).toBeGreaterThan(eyeHeightM({ height: "medium" }));
  });
});

describe("moodFor (SCR-1470)", () => {
  it("cuts the range from the minimum to the top into five equal steps", () => {
    expect([0, 19, 20, 50, 60, 80, 100].map((r) => moodFor(r, 0, 100))).toEqual([
      "very-sad",
      "very-sad",
      "sad",
      "neutral",
      "happy",
      "very-happy",
      "very-happy",
    ]);
    // Relative to the minimum: 50 is low when 40 ends the run.
    expect(moodFor(50, 40, 100)).toBe("very-sad");
    expect(moodFor(30, 40, 100)).toBe("very-sad");
  });

  it("keeps the face until a border is well passed", () => {
    expect(moodFor(40, 0, 100, "sad")).toBe("sad");
    expect(moodFor(42, 0, 100, "sad")).toBe("sad");
    expect(moodFor(43, 0, 100, "sad")).toBe("neutral");
    expect(moodFor(38, 0, 100, "neutral")).toBe("neutral");
    expect(moodFor(37, 0, 100, "neutral")).toBe("sad");
    expect(moodFor(90, 0, 100, "very-sad")).toBe("very-happy");
  });
});
