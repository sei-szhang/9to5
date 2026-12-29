import { describe, expect, it } from "vitest";
import { renderPixelRatio } from "../../render/renderer/view";
import { GAME_SPEED_FACTORS, GAME_SPEEDS, parseSettings } from "../../core";
import { modelOptions } from "./ModelField";

describe("settings options", () => {
  it("offers five speeds around normal, 20% apart", () => {
    expect(GAME_SPEEDS.map((v) => GAME_SPEED_FACTORS[v])).toEqual([0.6, 0.8, 1, 1.2, 1.4]);
  });

  it("starts a player with the old day length setting at normal speed", () => {
    const loaded = parseSettings({ game: { dayLengthMinutes: 20, seed: 4 } });
    expect(loaded.ok && loaded.value.game).toEqual({
      speed: "normal",
      textSpeed: "normal",
      vibrate: true,
      inGameHelp: true,
      seed: 4,
    });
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
