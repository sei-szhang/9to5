import { describe, expect, it } from "vitest";
import { STYLE_IDS } from "../../core";
import { daylightAt, NOON } from "./daylight";

describe("daylight", () => {
  it("is the style's own light without a clock and at midday", () => {
    expect(daylightAt(undefined, "lifelike")).toBe(NOON);
    expect(daylightAt(12 * 60, "lifelike")).toEqual(NOON);
  });

  it("is bright in the morning, golden in the afternoon and dim at dusk", () => {
    const morning = daylightAt(9 * 60, "lifelike");
    const afternoon = daylightAt(15 * 60, "lifelike");
    const dusk = daylightAt(17 * 60, "lifelike");
    expect(morning.sunPower).toBeGreaterThan(1);
    expect(afternoon.sun[2]).toBeLessThan(afternoon.sun[0]);
    expect(dusk.sunPower).toBeLessThan(1);
    expect(dusk.height).toBeLessThan(afternoon.height);
  });

  it("never gets too dark to read, in any style", () => {
    for (const style of STYLE_IDS)
      for (let minute = 9 * 60; minute <= 17 * 60; minute += 15) {
        const light = daylightAt(minute, style);
        expect(light.fillPower).toBeGreaterThanOrEqual(0.8);
        expect(light.sunPower).toBeGreaterThanOrEqual(0.7);
      }
  });

  it("stays gray in Noir", () => {
    const { sun, sky } = daylightAt(16 * 60, "noir");
    expect(new Set(sun).size).toBe(1);
    expect(new Set(sky).size).toBe(1);
  });
});
