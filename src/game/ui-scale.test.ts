import { describe, expect, it } from "vitest";
import { defaultSettings, parseSettings } from "../core";
import { resolveUiScale } from "./ui-scale";

describe("UI scale (SCR-250)", () => {
  it("defaults to auto, also for settings saved before the option existed", () => {
    expect(defaultSettings().ui.scale).toBe("auto");
    const old = parseSettings({ ui: { units: "metric" } });
    // The old units setting is dropped (SCR-984).
    expect(old.ok && old.value.ui).toEqual({ scale: "auto" });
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
