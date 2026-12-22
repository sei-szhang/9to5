import { describe, expect, it } from "vitest";
import { renderPixelRatio } from "../../render/renderer";
import { DAY_LENGTH_STOPS, DEFAULT_DAY_MINUTES, dayLengthStop } from "../play/day-length";
import { modelOptions } from "./ModelField";

describe("settings options", () => {
  it("puts the default day length in the middle of the slider", () => {
    expect(DAY_LENGTH_STOPS[(DAY_LENGTH_STOPS.length - 1) / 2]).toBe(DEFAULT_DAY_MINUTES);
    expect(DAY_LENGTH_STOPS[dayLengthStop(22)]).toBe(20);
  });

  it("keeps the chosen model in the dropdown when the list does not have it", () => {
    expect(modelOptions(["a", "b"], "c")).toEqual(["c", "a", "b"]);
    expect(modelOptions(["a", "b"], "b")).toEqual(["a", "b"]);
    expect(modelOptions([], "")).toEqual([]);
  });

  it("draws each quality preset differently, even on a 1x screen", () => {
    expect(renderPixelRatio("low", 1)).toBeLessThan(renderPixelRatio("medium", 1));
    expect(renderPixelRatio("medium", 3)).toBeLessThan(renderPixelRatio("high", 3));
  });
});
