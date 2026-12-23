import { describe, expect, it } from "vitest";
import { defaultSettings, parseSettings } from "../core";
import { resolveUiScale, resolveUiScales } from "./ui-scale";

describe("UI scale (SCR-250)", () => {
  it("defaults to 100 %, also for settings saved before the option existed", () => {
    expect(defaultSettings().ui.scale).toBe("100");
    const old = parseSettings({ ui: { units: "metric" } });
    // The old units setting is dropped (SCR-984).
    expect(old.ok && old.value.ui).toEqual(defaultSettings().ui);
    expect(defaultSettings().ui.scale).toBe("100");
  });

  it("follows the window when automatic and the setting when fixed", () => {
    expect(resolveUiScale("auto", 1280, 800)).toBe(1);
    expect(resolveUiScale("auto", 2560, 1440)).toBe(1.15);
    expect(resolveUiScale("130", 1280, 800)).toBe(1.3);
    expect(resolveUiScale("80", 2560, 1440)).toBe(0.8);
  });

  it("shows everything at 80% of that on a phone, upright or sideways (SCR-861)", () => {
    expect(resolveUiScale("auto", 390, 664)).toBe(0.8);
    expect(resolveUiScale("auto", 844, 390)).toBe(0.8);
    expect(resolveUiScale("100", 390, 664)).toBe(0.8);
    expect(resolveUiScale("130", 390, 664)).toBe(1.04);
    expect(resolveUiScale("auto", 320, 568)).toBe(0.72);
  });
});

describe("UI scale per area (SCR-1462)", () => {
  const ui = () => defaultSettings().ui;

  it("keeps the master's size everywhere for settings saved without areas", () => {
    const s = resolveUiScales(ui(), 1280, 800);
    expect([s.topLeft, s.topRight, s.bottomLeft, s.bottomCenter, s.bottomRight]).toEqual([
      1, 1, 1, 1, 1,
    ]);
    expect(s.joystick).toBe(1);
  });

  it("multiplies an area's scale into the master's", () => {
    const set = ui();
    set.scale = "90";
    set.areas.bottomCenter = "130";
    const s = resolveUiScales(set, 1280, 800);
    expect(s.bottomCenter).toBe(1.17);
    expect(s.bottomRight).toBe(0.9);
    expect(s.master).toBe(0.9);
  });

  it("holds the top blocks to what fits side by side", () => {
    const set = ui();
    set.scale = "130";
    set.areas.topLeft = "130";
    set.areas.topRight = "130";
    const s = resolveUiScales(set, 390, 664);
    expect(280 * s.topLeft + 116 * s.topRight).toBeLessThanOrEqual(390 - 24 + 0.001);
  });
});
